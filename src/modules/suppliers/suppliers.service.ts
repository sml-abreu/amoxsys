import { Injectable, BadRequestException, HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import { CsvService } from '../../common/services/csv.service';

interface CnpjCacheRecord {
  cnpj: string;
  name: string;
  source: string; // brasilapi | cache
  updatedAt: string; // ISO
}

@Injectable()
export class SuppliersService {
  private readonly cacheFilename = 'cnpj_cache.csv';
  private readonly headers = [
    { id: 'cnpj', title: 'cnpj' },
    { id: 'name', title: 'name' },
    { id: 'source', title: 'source' },
    { id: 'updatedAt', title: 'updatedAt' },
  ];

  constructor(private readonly csv: CsvService) {}

  private sanitizeCnpj(input: string): string {
    const digits = (input || '').replace(/\D/g, '');
    return digits;
  }

  private async getFromCache(cnpj: string): Promise<CnpjCacheRecord | null> {
    const all = await this.csv.readCsv<CnpjCacheRecord>(this.cacheFilename);
    const found = all.find(r => r.cnpj === cnpj);
    return found || null;
  }

  private async upsertCache(record: CnpjCacheRecord): Promise<void> {
    const all = await this.csv.readCsv<CnpjCacheRecord>(this.cacheFilename);
    const idx = all.findIndex(r => r.cnpj === record.cnpj);
    if (idx >= 0) {
      all[idx] = record;
      await this.csv.writeCsv<CnpjCacheRecord>(this.cacheFilename, all, this.headers);
    } else {
      await this.csv.appendCsv<CnpjCacheRecord>(this.cacheFilename, [record], this.headers);
    }
  }

  private async fetchFromBrasilApi(cnpj: string): Promise<string> {
    const url = `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`;
    let resp: any;
    try {
      const f = (globalThis as any).fetch;
      if (typeof f !== 'function') {
        throw new Error('fetch não disponível no runtime Node');
      }
      resp = await f(url, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'amoxsys/1.0 (CNPJ lookup)'
        }
      });
    } catch (e) {
      throw new HttpException('Falha de rede ao consultar BrasilAPI', HttpStatus.BAD_GATEWAY);
    }

    if (resp.status === 429) {
      throw new HttpException('Limite de consultas atingido pela BrasilAPI. Tente novamente mais tarde.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (resp.status === 404) {
      throw new NotFoundException('CNPJ não encontrado na BrasilAPI');
    }
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      throw new HttpException(`Erro da BrasilAPI: HTTP ${resp.status}${text ? ` - ${text}` : ''}`, HttpStatus.BAD_GATEWAY);
    }

    const data = await resp.json().catch(() => ({} as any));
    const name: string = data?.razao_social || data?.nome_fantasia || data?.razaoSocial || data?.nome || '';
    if (!name) {
      throw new HttpException('Resposta da BrasilAPI sem nome do fornecedor', HttpStatus.BAD_GATEWAY);
    }
    return name;
  }

  async resolveSupplierByCnpj(rawCnpj: string): Promise<{ cnpj: string; name: string; cached: boolean; source: string; updatedAt: string; }> {
    const cnpj = this.sanitizeCnpj(rawCnpj);
    if (cnpj.length !== 14) {
      throw new BadRequestException('CNPJ inválido. Informe 14 dígitos.');
    }

    // 1) Tenta cache
    const cached = await this.getFromCache(cnpj);
    if (cached) {
      return { cnpj, name: cached.name, cached: true, source: 'cache', updatedAt: cached.updatedAt };
    }

    // 2) Consulta BrasilAPI com tratamento de erros
    const name = await this.fetchFromBrasilApi(cnpj);

    const record: CnpjCacheRecord = {
      cnpj,
      name,
      source: 'brasilapi',
      updatedAt: new Date().toISOString(),
    };
    await this.upsertCache(record);

    return { cnpj, name, cached: false, source: 'brasilapi', updatedAt: record.updatedAt };
  }
}
