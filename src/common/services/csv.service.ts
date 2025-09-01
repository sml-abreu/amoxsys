import { Injectable } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import csvParser from 'csv-parser';
import * as csvWriter from 'csv-writer';
import { createReadStream } from 'fs';

// Serviço utilitário para leitura e escrita de arquivos CSV na pasta /data
@Injectable()
export class CsvService {
  private readonly dataPath = join(process.cwd(), 'data');

  // Garante que a pasta /data exista antes de ler/escrever
  async ensureDataDirectory(): Promise<void> {
    try {
      await fs.access(this.dataPath);
    } catch {
      await fs.mkdir(this.dataPath, { recursive: true });
    }
  }

  // Lê um CSV e retorna os registros tipados; se não existir, retorna array vazio
  async readCsv<T>(filename: string): Promise<T[]> {
    await this.ensureDataDirectory();
    const filePath = join(this.dataPath, filename);
    
    try {
      await fs.access(filePath);
    } catch {
      // Se o arquivo não existe, retorna array vazio
      return [];
    }

    return new Promise((resolve, reject) => {
      const results: T[] = [];
      createReadStream(filePath)
        .pipe(csvParser())
        .on('data', (data) => results.push(data))
        .on('end', () => resolve(results))
        .on('error', (error) => {
          console.error(`Erro ao ler arquivo CSV ${filename}:`, error);
          reject(error);
        });
    });
  }

  // Sobrescreve o CSV com os dados informados usando cabeçalhos fornecidos
  async writeCsv<T>(filename: string, data: T[], headers: Array<{ id: string; title: string }>): Promise<void> {
    await this.ensureDataDirectory();
    const filePath = join(this.dataPath, filename);
    
    const writer = csvWriter.createObjectCsvWriter({
      path: filePath,
      header: headers,
    });

    await writer.writeRecords(data);
  }

  // Anexa registros ao CSV; cria o arquivo se não existir, preservando cabeçalhos
  async appendCsv<T>(filename: string, data: T[], headers: Array<{ id: string; title: string }>): Promise<void> {
    await this.ensureDataDirectory();
    const filePath = join(this.dataPath, filename);
    
    let fileExists = true;
    try {
      await fs.access(filePath);
    } catch {
      fileExists = false;
    }

    const writer = csvWriter.createObjectCsvWriter({
      path: filePath,
      header: headers,
      append: fileExists,
    });

    await writer.writeRecords(data);
  }
}