import { HeadingSkeleton, ListRowsSkeleton, SkeletonRegion, ToolbarSkeleton } from "../Skeletons";

export default function PostsLoading() {
  return (
    <SkeletonRegion label="Memuat tulisan">
      <HeadingSkeleton />
      <ToolbarSkeleton withFilters />
      <ListRowsSkeleton rows={5} />
    </SkeletonRegion>
  );
}
