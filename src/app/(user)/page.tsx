import { requireUser } from "../session";

export const instant = false;

export default async function HomePage() {
  const user = await requireUser();
  return <h1>{user.name}</h1>;
}
