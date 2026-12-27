import { markdownResponse } from '@/features/docs/markdown';

export const dynamic = 'force-static';

export const GET = () => markdownResponse('live');
