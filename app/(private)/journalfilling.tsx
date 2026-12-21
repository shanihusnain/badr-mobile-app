import { useGetMe } from "@/src/api/queries/useGetMe";
import { JournalFillingScreen } from "@/src/screens/private/journalfilling";

export default function JournalFillingRoute() {
  const { data: meUser } = useGetMe();
  const userName =
    meUser?.username?.trim() ||
    meUser?.email?.split("@")[0]?.trim() ||
    undefined;
  return <JournalFillingScreen userName={userName} />;
}
