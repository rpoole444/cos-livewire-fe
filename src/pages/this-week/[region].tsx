import { GetServerSideProps } from 'next';
import ThisWeekGuide from '@/components/ThisWeekGuide';
import { RegionFilterValue, isMusicRegionSlug } from '@/constants/regions';
import { resolveWeeklyStart } from '@/util/weeklyRange';

type ThisWeekRegionPageProps = {
  region: RegionFilterValue;
  date: string;
};

export default function ThisWeekRegionPage({ region, date }: ThisWeekRegionPageProps) {
  return <ThisWeekGuide initialRegion={region} date={date} />;
}

export const getServerSideProps: GetServerSideProps<ThisWeekRegionPageProps> = async (context) => {
  const region = context.params?.region;

  if (typeof region !== 'string' || !isMusicRegionSlug(region)) {
    return { notFound: true };
  }

  return {
    props: {
      region,
      date: resolveWeeklyStart(context.query.date),
    },
  };
};
