import { router } from "expo-router";
import { RestaurantForm } from "@/features/owner/forms";
import { useRestaurant } from "@/features/owner/restaurant";
import { OwnerPage, SetupHeader } from "@/features/owner/ui";

export default function SetupProfil() {
  const { restaurant, reload } = useRestaurant();
  return (
    <OwnerPage>
      <SetupHeader step={1} title="Profil restoran" />
      <RestaurantForm
        restaurant={restaurant ?? null}
        submitLabel="Simpan dan lanjut"
        onDone={async () => {
          await reload();
          router.push("/owner/setup/menu");
        }}
      />
    </OwnerPage>
  );
}
