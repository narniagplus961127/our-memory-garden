import { NotFoundContent } from "@/components/not-found-content";
import { GardenHeader } from "@/components/garden-header";
import { GardenFooter } from "@/components/garden-footer";
export default async function NotFound() {
  return (
    <>
      <GardenHeader />
      <NotFoundContent />
      <GardenFooter />
    </>
  );
}
