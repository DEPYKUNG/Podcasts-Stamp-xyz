import { readVolumeByNumber } from "../../../../lib/volumes";
export const dynamic="force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{number:string}>}){try{const number=Number((await params).number);const volume=Number.isInteger(number)?await readVolumeByNumber(number):null;return volume?Response.json(volume):Response.json({error:"not_found"},{status:404});}catch{return Response.json({error:"volume_failed"},{status:503});}}
