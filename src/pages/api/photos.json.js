// 照片 JSON API（构建时生成静态文件，App 消费）
import photosData from '../../data/photos.json';

export const GET = async () => {
  const photos = [...photosData].reverse();

  return new Response(
    JSON.stringify({ updated: new Date().toISOString(), photos }, null, 2),
    {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  );
};
