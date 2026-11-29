import { getBriefing } from "@/lib/briefing/api";
import { ApiUnavailableError } from "@/lib/cases/api";
import { HomeNewsLive } from "@/components/home/HomeNews";

export async function HomeNewsServer() {
  try {
    const data = await getBriefing();
    if (data.news.length === 0) return null;
    return <HomeNewsLive news={data.news.slice(0, 5)} />;
  } catch (error) {
    if (!(error instanceof ApiUnavailableError)) console.error(error);
    return null;
  }
}
