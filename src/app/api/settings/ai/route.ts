import { getAiSettings, saveAiSettings } from '@/lib/ai/settings';
import { handleRouteError, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return ok(await getAiSettings());
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(request: Request) {
  try {
    return ok(await saveAiSettings(await request.json()));
  } catch (error) {
    return handleRouteError(error);
  }
}
