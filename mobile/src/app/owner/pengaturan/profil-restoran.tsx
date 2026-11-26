import { router } from "expo-router";
import { RestaurantForm } from "@/features/owner/forms";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { OwnerPage } from "@/features/owner/ui";

export default function ProfilRestoran() {
  const { r, reload } = useMyRestaurant();
  return (
    <OwnerPage header>
      <RestaurantForm
        restaurant={r}
        submitLabel="Simpan"
        onDone={async () => {
          await reload();
          router.back();
        }}
      />
    </OwnerPage>
  );
}
