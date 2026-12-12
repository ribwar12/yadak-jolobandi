import { BlogDetailView } from "@/components/storefront/blog/blog-detail-view";

export default async function BlogPostDetailPage({ params }) {
  const resolvedParams = await params;
  return <BlogDetailView slug={resolvedParams?.slug} />;
}
