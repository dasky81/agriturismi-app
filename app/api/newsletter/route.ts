import { NextResponse } from "next/server";
export async function POST(){return NextResponse.json({errore:"Le iscrizioni alla newsletter saranno disponibili dopo il lancio."},{status:503});}
