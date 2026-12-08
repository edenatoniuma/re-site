import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { sortPosts } from '../utils/format';

export async function GET(context) {
  const posts = sortPosts(await getCollection('posts'));

  return rss({
    title: 'RAISE EXCEPTION',
    description: '付超俊 · 全栈开发工程师（Agent 方向）· 成都',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.summary,
      link: `/blog/${post.id}/`,
    })),
  });
}
