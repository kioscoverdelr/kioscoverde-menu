import { MenuApp } from "@/components/MenuApp";
import { loadMenu } from "@/lib/menu";

export default async function HomePage() {
  const menu = await loadMenu();

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <MenuApp settings={menu.settings} categories={menu.categories} />
    </div>
  );
}
