import { NextResponse } from "next/server";
export async function POST(){return NextResponse.json({errore:"La funzione AI sarà disponibile dopo il lancio."},{status:503});}
