import { HomePageView } from '@/components/main/overview/home-page-view';
import { config } from '@/config';

export const metadata = { title: `Welcome | ${config.site.name}` };

export default function Page() {
  return <HomePageView />;
}
