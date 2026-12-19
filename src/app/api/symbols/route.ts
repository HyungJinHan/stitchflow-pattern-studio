import { NextResponse } from 'next/server';
import { customSymbolSchema } from '@/lib/schemas';
import { authed } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { getRepository, SymbolsTableMissing } from '@/lib/server/repository';
import { checkSymbolNames } from './names';

/** 내 기호 목록 + 기호마다 쓰는 작품 (DB 표가 아직 없으면 빈 목록과 setup 표시) */
export const GET = authed(async () => {
  const repo = getRepository();
  try {
    const [symbols, usage] = await Promise.all([repo.listSymbols(), repo.symbolUsage()]);
    return NextResponse.json({ symbols, usage, setup: true });
  } catch (e) {
    if (e instanceof SymbolsTableMissing) return NextResponse.json({ symbols: [], usage: {}, setup: false });
    throw e;
  }
});

/** 내 기호 만들기 */
export const POST = authed(async (req: Request) => {
  const symbol = customSymbolSchema.parse(await req.json());
  const repo = getRepository();
  try {
    const taken = checkSymbolNames(symbol, await repo.listSymbols());
    if (taken) return apiError(400, 'symbolNameTaken', { name: taken });
    return NextResponse.json(await repo.saveSymbol(symbol));
  } catch (e) {
    if (e instanceof SymbolsTableMissing) return apiError(503, 'symbolsTableMissing');
    throw e;
  }
});
