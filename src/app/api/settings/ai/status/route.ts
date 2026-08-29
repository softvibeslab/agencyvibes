import { PROVIDER_ORDER, getProvider } from '@/lib/ai/registry';
import { handleRouteError, ok } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const statuses = await Promise.all(
      PROVIDER_ORDER.map(async (id) => {
        const provider = getProvider(id);
        const status = await provider.status();
        return {
          id,
          label: provider.label,
          authKind: provider.authKind,
          hint: provider.connectHint(),
          ...status,
        };
      }),
    );
    return ok({ providers: statuses });
  } catch (error) {
    return handleRouteError(error);
  }
}
