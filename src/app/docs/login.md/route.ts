import { loginDocsMarkdown, textMarkdown } from '@/features/docs/markdown';

export const dynamic = 'force-static';

export const GET = () => textMarkdown(loginDocsMarkdown());
