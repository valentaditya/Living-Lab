import { HeadingSkeleton, ListRowsSkeleton, SkeletonRegion, ToolbarSkeleton } from "../Skeletons";

export default function InboxLoading() {
  return (
    <SkeletonRegion label="Memuat pesan">
      <HeadingSkeleton />
      <ToolbarSkeleton withFilters />
      <ListRowsSkeleton rows={6} />
    </SkeletonRegion>
  );
}
