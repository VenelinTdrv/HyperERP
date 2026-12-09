import { createFileRoute } from '@tanstack/react-router';
import { ClientTurnoverReport } from '@/components/client-turnover-report';
import { reportHead } from '@/lib/reports-data';

export const Route = createFileRoute('/_workspace/reports/client-turnover')({
  head: () => reportHead('clientTurnover'),
  component: () => <ClientTurnoverReport />,
});
