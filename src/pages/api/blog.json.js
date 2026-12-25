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

  // updated 取「最新一篇文章的日期」而不是 new Date()：
  // 后者每次构建都变，让这个文件永远处于「已改动」状态，
  // 也失去了「这份数据什么时候变的」这个含义
  const updated = posts.length ? posts[0].date : null;

  return new Response(
    JSON.stringify({ updated, posts }, null, 2),
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  );
};
