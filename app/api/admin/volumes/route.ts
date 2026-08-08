import { requireAdminApi } from "../../../../lib/auth";
import { ensureDatabase } from "../../../../lib/db";
import { readVolumes } from "../../../../lib/volumes";

export async function GET(){const auth=await requireAdminApi();if(!auth.ok)return auth.response;return Response.json({volumes:await readVolumes({includeDrafts:true,includeHidden:true,preserveRepresentativeSlots:true,includeWithdrawnMembers:true})});}
export async function POST(){const auth=await requireAdminApi();if(!auth.ok)return auth.response;const db=await ensureDatabase();const id=crypto.randomUUID();const now=new Date().toISOString();await db.prepare(`INSERT INTO volumes(id,title,introduction,status,is_visible,created_at,updated_at) VALUES(?,'未命名卷','','draft',1,?,?)`).bind(id,now,now).run();return Response.json({id},{status:201});}
