import { Card, ErrorText } from "@/components/nota/ui";
import { CategoryAdd, CategoryManager } from "@/features/owner/forms";
import { loadMenu, useLive } from "@/features/owner/data";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { OwnerPage, SectionTitle } from "@/features/owner/ui";

export default function Kategori() {
  const { r } = useMyRestaurant();
  const { data, error, refresh, refreshing, pull } = useLive(() => loadMenu(r.id));
  return (
    <OwnerPage header onRefresh={pull} refreshing={refreshing}>
      <ErrorText>{error}</ErrorText>
      {data && <CategoryManager key={data.categories.map((c) => c.id + c.name).join()} categories={data.categories} items={data.items} onChanged={refresh} />}
      <Card style={{ gap: 12 }}>
        <SectionTitle>Tambah kategori</SectionTitle>
        <CategoryAdd restaurantId={r.id} onAdded={refresh} />
      </Card>
    </OwnerPage>
  );
}
