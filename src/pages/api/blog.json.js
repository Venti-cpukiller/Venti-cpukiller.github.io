// 博客文章 JSON API（构建时生成静态文件，App 消费）
import { getCollection } from 'astro:content';

export const GET = async () => {
  const posts = (await getCollection('blog', ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
    .map((p) => ({
      slug: p.id,
      title: p.data.title,
      description: p.data.description ?? '',
      date: p.data.date.toISOString().slice(0, 10),
      tags: p.data.tags,
      cover: p.data.cover ?? null,
      url: `/blog/${p.id}/`,
    }));

  return new Response(
    JSON.stringify({ updated: new Date().toISOString(), posts }, null, 2),
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  );
};
