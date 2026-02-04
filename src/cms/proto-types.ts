/**
 * TypeScript types for CMS Protobuf messages
 * Generated to match proto definitions in /mnt/d/users/quang/riptik/api/proto/v1/cms
 */

// ============================================================================
// ARTICLE TYPES
// ============================================================================

export interface Article {
  id: string;
  organizerId: number; // int64
  slug: string;
  title: Record<string, string>;
  content: Record<string, string>;
  excerpt: Record<string, string>;
  featuredImageId?: string;
  authorId?: string;
  eventId?: number;
  type: string;
  isFeatured: boolean;
  position?: number;
  status: string; // "draft" | "published" | "archived"
  publishDate?: string;
  metadata: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  featuredImage?: Image;
}

export interface ListArticlesRequest {
  organizerId: number; // int64
  status?: string;
  eventId?: number;
  type?: string;
  limit: number; // int32
  offset: number; // int32
}

export interface ListArticlesResponse {
  success: boolean;
  articles: Article[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

export interface GetArticleRequest {
  id: string;
  organizerId?: number;
}

export interface GetArticleResponse {
  success: boolean;
  article: Article;
  errorCode: string;
  errorMessage: string;
}

export interface CreateArticleRequest {
  organizerId: number;
  slug: string;
  title: Record<string, string>;
  content: Record<string, string>;
  excerpt: Record<string, string>;
  featuredImageId?: string;
  eventId?: number;
  type: string;
  isFeatured: boolean;
  status: string;
  publishDate?: string;
  metadata: Record<string, string>;
}

export interface CreateArticleResponse {
  success: boolean;
  article: Article;
  errorCode: string;
  errorMessage: string;
}

export interface UpdateArticleRequest {
  id: string;
  title?: Record<string, string>;
  content?: Record<string, string>;
  excerpt?: Record<string, string>;
  featuredImageId?: string;
  eventId?: number;
  type?: string;
  isFeatured?: boolean;
  position?: number;
  status?: string;
  publishDate?: string;
  metadata?: Record<string, string>;
}

export interface UpdateArticleResponse {
  success: boolean;
  article: Article;
  errorCode: string;
  errorMessage: string;
}

export interface DeleteArticleRequest {
  id: string;
}

export interface DeleteArticleResponse {
  success: boolean;
  errorCode: string;
  errorMessage: string;
}

export interface PublishArticleRequest {
  id: string;
  publishDate?: string;
}

export interface PublishArticleResponse {
  success: boolean;
  article: Article;
  errorCode: string;
  errorMessage: string;
}

export interface UnpublishArticleRequest {
  id: string;
}

export interface UnpublishArticleResponse {
  success: boolean;
  article: Article;
  errorCode: string;
  errorMessage: string;
}

export interface ListFeaturedArticlesRequest {
  organizerId: number;
  limit: number;
  offset: number;
}

export interface ListFeaturedArticlesResponse {
  success: boolean;
  articles: Article[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

export interface ListArticlesByTypeRequest {
  organizerId: number;
  type: string;
  limit: number;
  offset: number;
}

export interface ListArticlesByTypeResponse {
  success: boolean;
  articles: Article[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

export interface ListRelatedArticlesRequest {
  articleId: string;
  limit: number;
  offset: number;
}

export interface ListRelatedArticlesResponse {
  success: boolean;
  articles: Article[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

// ============================================================================
// PAGE TYPES
// ============================================================================

export interface Page {
  id: string;
  organizerId: number;
  slug: string;
  title: Record<string, string>;
  content: Record<string, string>;
  isFeatured: boolean;
  status: string;
  publishDate?: string;
  metadata: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface ListPagesRequest {
  organizerId: number;
  status?: string;
  limit: number;
  offset: number;
}

export interface ListPagesResponse {
  success: boolean;
  pages: Page[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

export interface GetPageRequest {
  id: string;
  organizerId?: number;
}

export interface GetPageResponse {
  success: boolean;
  page: Page;
  errorCode: string;
  errorMessage: string;
}

export interface CreatePageRequest {
  organizerId: number;
  slug: string;
  title: Record<string, string>;
  content: Record<string, string>;
  isFeatured: boolean;
  status: string;
  publishDate?: string;
  metadata: Record<string, string>;
}

export interface CreatePageResponse {
  success: boolean;
  page: Page;
  errorCode: string;
  errorMessage: string;
}

export interface UpdatePageRequest {
  id: string;
  title?: Record<string, string>;
  content?: Record<string, string>;
  isFeatured?: boolean;
  status?: string;
  publishDate?: string;
  metadata?: Record<string, string>;
}

export interface UpdatePageResponse {
  success: boolean;
  page: Page;
  errorCode: string;
  errorMessage: string;
}

export interface DeletePageRequest {
  id: string;
}

export interface DeletePageResponse {
  success: boolean;
  errorCode: string;
  errorMessage: string;
}

export interface PublishPageRequest {
  id: string;
  publishDate?: string;
}

export interface PublishPageResponse {
  success: boolean;
  page: Page;
  errorCode: string;
  errorMessage: string;
}

export interface UnpublishPageRequest {
  id: string;
}

export interface UnpublishPageResponse {
  success: boolean;
  page: Page;
  errorCode: string;
  errorMessage: string;
}

// ============================================================================
// TAG TYPES
// ============================================================================

export interface Tag {
  id: string;
  organizerId: number;
  name: Record<string, string>;
  slug: string;
  description?: Record<string, string>;
  color?: string;
  parentId?: string;
  position?: number;
  createdAt: string;
  updatedAt: string;
  children?: Tag[];
}

export interface ListTagsRequest {
  organizerId: number;
  limit: number;
  offset: number;
}

export interface ListTagsResponse {
  success: boolean;
  tags: Tag[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

export interface GetTagRequest {
  id: string;
}

export interface GetTagResponse {
  success: boolean;
  tag: Tag;
  errorCode: string;
  errorMessage: string;
}

export interface GetTagBySlugRequest {
  slug: string;
  organizerId: number;
}

export interface GetTagBySlugResponse {
  success: boolean;
  tag: Tag;
  errorCode: string;
  errorMessage: string;
}

export interface GetTagHierarchyRequest {
  organizerId: number;
}

export interface GetTagHierarchyResponse {
  success: boolean;
  tags: Tag[];
  errorCode: string;
  errorMessage: string;
}

export interface GetTagChildrenRequest {
  parentId: string;
}

export interface GetTagChildrenResponse {
  success: boolean;
  tags: Tag[];
  errorCode: string;
  errorMessage: string;
}

export interface CreateTagRequest {
  organizerId: number;
  name: Record<string, string>;
  slug: string;
  description?: Record<string, string>;
  color?: string;
  parentId?: string;
}

export interface CreateTagResponse {
  success: boolean;
  tag: Tag;
  errorCode: string;
  errorMessage: string;
}

export interface UpdateTagRequest {
  id: string;
  name?: Record<string, string>;
  description?: Record<string, string>;
  color?: string;
  parentId?: string;
  position?: number;
}

export interface UpdateTagResponse {
  success: boolean;
  tag: Tag;
  errorCode: string;
  errorMessage: string;
}

export interface DeleteTagRequest {
  id: string;
}

export interface DeleteTagResponse {
  success: boolean;
  errorCode: string;
  errorMessage: string;
}

// ============================================================================
// IMAGE TYPES
// ============================================================================

export interface Image {
  id: string;
  organizerId: number;
  fileName: string;
  originalName: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  url: string;
  thumbnailUrl?: string;
  s3Key?: string;
  metadata: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface ListImagesRequest {
  organizerId: number;
  limit: number;
  offset: number;
}

export interface ListImagesResponse {
  success: boolean;
  images: Image[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

export interface GetImageRequest {
  id: string;
}

export interface GetImageResponse {
  success: boolean;
  image: Image;
  errorCode: string;
  errorMessage: string;
}

export interface CreateImageRequest {
  organizerId: number;
  fileName: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  url: string;
  s3Key?: string;
}

export interface CreateImageResponse {
  success: boolean;
  image: Image;
  errorCode: string;
  errorMessage: string;
}

export interface UpdateImageRequest {
  id: string;
  fileName?: string;
  metadata?: Record<string, string>;
}

export interface UpdateImageResponse {
  success: boolean;
  image: Image;
  errorCode: string;
  errorMessage: string;
}

export interface DeleteImageRequest {
  id: string;
}

export interface DeleteImageResponse {
  success: boolean;
  errorCode: string;
  errorMessage: string;
}

// ============================================================================
// COLLECTION TYPES
// ============================================================================

export interface Collection {
  id: string;
  organizerId: number;
  name: Record<string, string>;
  description?: Record<string, string>;
  position?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ListCollectionsRequest {
  organizerId: number;
  limit: number;
  offset: number;
}

export interface ListCollectionsResponse {
  success: boolean;
  collections: Collection[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

export interface GetCollectionRequest {
  id: string;
}

export interface GetCollectionResponse {
  success: boolean;
  collection: Collection;
  errorCode: string;
  errorMessage: string;
}

export interface GetCollectionChildrenRequest {
  parentId: string;
}

export interface GetCollectionChildrenResponse {
  success: boolean;
  collections: Collection[];
  errorCode: string;
  errorMessage: string;
}

export interface CreateCollectionRequest {
  organizerId: number;
  name: Record<string, string>;
  description?: Record<string, string>;
}

export interface CreateCollectionResponse {
  success: boolean;
  collection: Collection;
  errorCode: string;
  errorMessage: string;
}

export interface UpdateCollectionRequest {
  id: string;
  name?: Record<string, string>;
  description?: Record<string, string>;
  position?: number;
}

export interface UpdateCollectionResponse {
  success: boolean;
  collection: Collection;
  errorCode: string;
  errorMessage: string;
}

export interface DeleteCollectionRequest {
  id: string;
}

export interface DeleteCollectionResponse {
  success: boolean;
  errorCode: string;
  errorMessage: string;
}

export interface ListCollectionMediaRequest {
  collectionId: string;
  limit: number;
  offset: number;
}

export interface ListCollectionMediaResponse {
  success: boolean;
  images: Image[];
  total: number;
  count: number;
  errorCode: string;
  errorMessage: string;
}

export interface AddMediaToCollectionRequest {
  collectionId: string;
  imageId: string;
}

export interface AddMediaToCollectionResponse {
  success: boolean;
  errorCode: string;
  errorMessage: string;
}

export interface RemoveMediaFromCollectionRequest {
  collectionId: string;
  imageId: string;
}

export interface RemoveMediaFromCollectionResponse {
  success: boolean;
  errorCode: string;
  errorMessage: string;
}
