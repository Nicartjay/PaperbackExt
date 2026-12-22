import { ContentRating } from "@paperback/types";
import {
  containsTitle,
  PublicChapter,
  PublicDataClient,
  PublicDataExtension,
  queryString,
  segment,
} from "../utils/public-data/template";

interface AccessTokensDto {
  apps: Record<string, { instance: string }>;
}

interface PostDto {
  title: string;
  slug: string;
  firstPublishedDate: string;
}

interface PostsDto {
  posts: PostDto[];
  pagingMetadata: { total: number };
}

interface PostPageDto {
  postPage: {
    post: {
      richContent?: {
        nodes?: {
          imageData?: { image?: { src?: { id?: string } } };
        }[];
      };
    };
  };
}

const BLOG_APP_ID = "14bcded7-0066-7c35-14d7-466cb3f09103";
const MEDIA_URL = "https://static.wixstatic.com/media";
const POSTS_PER_QUERY = 100;
const SERIES_ID = "archive";
const SERIES_TITLE = "Extra Fabulous Comics";
const AUTHOR = "Zach M. Stafford";
const COVER = `${MEDIA_URL}/904535_d7187dcb8545431db8f80865f59ef376~mv2.png`;
const DESCRIPTION =
  "comics from hell and beyond, beyond hell, the field beyond hell where they grow corn and shit. Shit comics from the cornfield beyond hell";

async function visitorHeaders(
  client: PublicDataClient,
): Promise<Record<string, string>> {
  const tokens = await client.cachedJson<AccessTokensDto>(
    "/_api/v1/access-tokens",
    300,
  );
  const instance = tokens.apps?.[BLOG_APP_ID]?.instance;
  if (!instance) {
    throw new Error("Could not obtain public visitor token for blog API.");
  }
  return { authorization: instance };
}

export const ExtraFabulousComics = new PublicDataExtension({
  name: SERIES_TITLE,
  baseUrl: "https://www.extrafabulouscomics.com",
  contentRating: ContentRating.MATURE,
  langCode: "🇬🇧",
  latest: false,
  sharePath: () => "/archive",
  list(_client, page, _order, q) {
    if (page > 1 || !containsTitle(q, SERIES_TITLE)) {
      return { items: [], next: false };
    }
    return {
      items: [{ id: SERIES_ID, title: SERIES_TITLE, cover: COVER }],
      next: false,
    };
  },
  details() {
    return {
      id: SERIES_ID,
      title: SERIES_TITLE,
      cover: COVER,
      author: AUTHOR,
      artist: AUTHOR,
      synopsis: DESCRIPTION,
      status: "Ongoing",
    };
  },
  async chapters(client) {
    const headers = await visitorHeaders(client);
    const allPosts: PostDto[] = [];
    let offset = 0;
    let total = Infinity;

    while (offset < total) {
      const { body } = await client.request(
        "/_api/communities-blog-node-api/v3/posts/query",
        "application/json",
        { query: { paging: { offset, limit: POSTS_PER_QUERY } } },
        headers,
      );
      const data = JSON.parse(body) as PostsDto;
      const posts = data.posts ?? [];
      if (!posts.length) break;
      allPosts.push(...posts);
      total = data.pagingMetadata?.total ?? allPosts.length;
      offset += posts.length;
    }

    return allPosts.map(
      (post, index): PublicChapter => ({
        id: post.slug,
        title: post.title,
        number: allPosts.length - index,
        date: post.firstPublishedDate,
      }),
    );
  },
  async pages(client, chapterId) {
    const headers = await visitorHeaders(client);
    const { body } = await client.request(
      `/_api/blog-frontend-adapter-public/v2/post-page/${segment(chapterId)}${queryString({ languageCode: "en" })}`,
      "application/json",
      undefined,
      headers,
    );
    const data = JSON.parse(body) as PostPageDto;
    const nodes = data.postPage?.post?.richContent?.nodes ?? [];
    return nodes.flatMap((node) => {
      const id = node.imageData?.image?.src?.id;
      return id ? [`${MEDIA_URL}/${id}`] : [];
    });
  },
});
