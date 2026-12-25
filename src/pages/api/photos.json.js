// 照片 JSON API（构建时生成静态文件，App 消费）
import photosData from '../../data/photos.json';

export const GET = async () => {
  const photos = [...photosData].reverse();

  // updated 取最新一张照片的日期，而不是 new Date()（后者每次构建都变，
  // 让文件永远「已改动」，也失去了本身的含义）
  const updated = photos.length
    ? photos.map((p) => p.date).sort().at(-1)
    : null;

  return new Response(
    JSON.stringify({ updated, photos }, null, 2),
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  );
};
