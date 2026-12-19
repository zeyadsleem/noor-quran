import type { LayoutServerLoad } from './$types';
import { loadStudent } from '#lib/server/student-data.ts';
export const load: LayoutServerLoad = ({ locals, platform }) => loadStudent(locals, platform);
