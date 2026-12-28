import { revalidatePath, updateTag } from "next/cache";

export function refreshMenu() {
  updateTag("menu");
  revalidatePath("/");
  revalidatePath("/admin");
}
