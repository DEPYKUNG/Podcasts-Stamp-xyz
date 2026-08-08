import { readVolumes } from "../../../lib/volumes";
export const dynamic="force-dynamic";
export async function GET(){try{return Response.json({items:await readVolumes()});}catch{return Response.json({error:"volumes_failed"},{status:503});}}
