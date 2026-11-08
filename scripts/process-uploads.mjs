// 处理 upload/raw/ 里的原始照片（GitHub Actions 调用）：
// 1. 抹除全部 EXIF（含 GPS）—— 隐私
// 2. 长边降采样到 2560px —— 网页展示足够
// 3. 以 slug 命名归档到 src/assets/photos/
// 4. 登记进 src/data/photos.json（去重）
// 5. 清理 upload/raw 与 upload/meta 中已处理文件
import sharp from 'sharp';
import { readdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';

const RAW = 'upload/raw';
const META = 'upload/meta';
const OUT = 'src/assets/photos';
const DATA = 'src/data/photos.json';

const run = async () => {
  let files = [];
  try {
    files = (await readdir(RAW)).filter((f) =>
      /\.(jpe?g|png|webp)$/i.test(f),
    );
  } catch {
    console.log('upload/raw 不存在，无事可做');
    return;
  }
  if (!files.length) {
    console.log('没有待处理的原始照片');
    return;
  }

  const data = JSON.parse(await readFile(DATA, 'utf8'));
  let added = 0;

  for (const f of files) {
    const base = f.replace(/\.[^.]+$/, '');
    const src = path.join(RAW, f);

    // 读同名说明文件（App 上传时一并写入）：{ caption, date }
    let meta = { caption: base, date: new Date().toISOString().slice(0, 10) };
    try {
      meta = {
        ...meta,
        ...JSON.parse(await readFile(path.join(META, base + '.json'), 'utf8')),
      };
    } catch {
      /* 无说明文件就用默认值 */
    }

    // slug：优先用说明里的，否则用文件名清洗
    const slug = (meta.slug || base)
      .toLowerCase()
      .replace(/[^\w-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);

    const dest = path.join(OUT, slug + '.jpg');
    await sharp(src)
      .resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(dest);

    if (!data.some((p) => p.slug === slug)) {
      data.unshift({
        slug,
        file: './' + slug + '.jpg',
        alt: meta.caption,
        caption: meta.caption,
        date: meta.date,
      });
      added++;
    }

    // 处理完删掉原始件与说明（已归档进仓库历史）
    await rm(src, { force: true });
    await rm(path.join(META, base + '.json'), { force: true });
    console.log('processed:', f, '->', slug + '.jpg');
  }

  await writeFile(DATA, JSON.stringify(data, null, 2) + '\n');
  console.log(`完成：处理 ${files.length} 张，新增登记 ${added} 条`);
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
