import { SkeletonList } from "@/components/ui/Skeleton";

/** Instant skeleton while any route's server content streams in. */
export default function RouteLoading() {
  return <SkeletonList className="pt-10" />;
}
