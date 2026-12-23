import { GetServerSideProps } from 'next';
import ThisWeekGuide from '@/components/ThisWeekGuide';
import { resolveWeeklyStart } from '@/util/weeklyRange';

type Props = { date: string };

export default function ThisWeekPage({ date }: Props) {
  return <ThisWeekGuide date={date} />;
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ query }) => ({
  props: { date: resolveWeeklyStart(query.date) },
});
