import { PageSkeleton } from "./Skeleton";

// Route-level Suspense fallback: a skeleton shaped like a typical page.
export default function PageLoader() {
  return <PageSkeleton />;
}
