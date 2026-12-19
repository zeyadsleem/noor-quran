import type { LayoutServerLoad } from './$types';
import { loadAdmin } from '#lib/server/student-data.ts';
export const load: LayoutServerLoad = ({ locals, platform }) => loadAdmin(locals, platform);
