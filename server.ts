import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Helper to get GoogleGenAI client with required header
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// API: Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!process.env.GEMINI_API_KEY,
    timestamp: new Date().toISOString()
  });
});

// API: Extract invoice data to auto-generate Purchase Order
app.post('/api/extract-invoice', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Se requiere la imagen en base64 de la factura.' });
    }

    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'No se ha configurado la API Key de Gemini en el entorno.',
        fallback: true
      });
    }

    // Clean base64 header if included (e.g. data:image/jpeg;base64,...)
    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: mimeType
            }
          },
          {
            text: `Analiza esta fotografía o escaneo de factura y extrae con máxima rigurosidad contable todos los datos necesarios para generar una Orden de Compra (OC).
Identifica el proveedor emisor (nombre de la empresa o persona, RUC/NIT/RFC/CIF de 11 dígitos en Perú u otro país, contacto comercial, teléfono, dirección), el número de factura original (ej. F050-0009622), fecha de emisión, los ítems individuales con código o descripción, cantidad (ej. 4), unidad de medida (ej. BOL, UNID, MTR, KG), precio unitario, porcentaje de IGV/IVA (18% en Perú o según factura) y total de cada ítem con impuestos, subtotal general (Total Gravado), total impuestos (IGV) y total a pagar (Importe Total en Soles PEN o la moneda indicada). Sugiere el área o departamento de la empresa compradora más adecuado para este tipo de compra (por ejemplo: 'Mantenimiento e Infraestructura', 'Planta de Molinería y Producción', 'Logística y Almacén de Granos', 'Administración y Finanzas').`
          }
        ]
      },
      config: {
        systemInstruction: `Eres un auditor contable experto en digitalización de facturas tributarias (incluyendo facturación electrónica SUNAT de Perú, Colombia y Latinoamérica) y aprovisionamiento corporativo para empresas como Molino Don Julio S.A.C. Tu objetivo es transformar imágenes de facturas en datos estructurados limpios y exactos para generar Órdenes de Compra formales. Responde estrictamente con el esquema JSON especificado.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            supplierName: { type: Type.STRING, description: 'Razón social del proveedor o emisor de la factura' },
            supplierTaxId: { type: Type.STRING, description: 'Identificación fiscal (NIT, RUT, RFC, CIF o TAX ID)' },
            supplierContact: { type: Type.STRING, description: 'Persona o departamento de contacto si figura' },
            supplierPhone: { type: Type.STRING, description: 'Teléfono del proveedor' },
            supplierEmail: { type: Type.STRING, description: 'Correo electrónico del proveedor' },
            supplierAddress: { type: Type.STRING, description: 'Dirección física y ciudad del proveedor' },
            invoiceNumber: { type: Type.STRING, description: 'Número o folio de la factura original' },
            issueDate: { type: Type.STRING, description: 'Fecha de emisión en formato YYYY-MM-DD' },
            currency: { type: Type.STRING, description: 'Moneda (COP, USD, MXN, EUR u otra detectada)' },
            suggestedArea: { type: Type.STRING, description: 'Área o departamento sugerido para imputar este gasto' },
            paymentCondition: { type: Type.STRING, description: 'Condición de pago (ej. Contado, Crédito 30 días)' },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING, description: 'Código o referencia del artículo/servicio' },
                  description: { type: Type.STRING, description: 'Descripción detallada del bien o servicio' },
                  quantity: { type: Type.NUMBER, description: 'Cantidad facturada' },
                  unit: { type: Type.STRING, description: 'Unidad de medida (UNID, CAJA, SERV, HORA, etc.)' },
                  unitPrice: { type: Type.NUMBER, description: 'Precio unitario sin IVA' },
                  discountPercent: { type: Type.NUMBER, description: 'Porcentaje de descuento si aplica' },
                  taxRate: { type: Type.NUMBER, description: 'Tasa de IVA en porcentaje (ej: 19, 16, 0)' },
                  total: { type: Type.NUMBER, description: 'Total de la línea con impuestos' }
                },
                required: ['description', 'quantity', 'unitPrice', 'total']
              }
            },
            subtotal: { type: Type.NUMBER, description: 'Subtotal neto antes de impuestos' },
            totalTax: { type: Type.NUMBER, description: 'Total valor de impuestos o IVA' },
            totalAmount: { type: Type.NUMBER, description: 'Monto total a pagar de la factura' },
            notes: { type: Type.STRING, description: 'Observaciones o notas adicionales extraídas de la factura' }
          },
          required: ['supplierName', 'supplierTaxId', 'items', 'totalAmount']
        }
      }
    });

    const parsedData = JSON.parse(response.text || '{}');
    return res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error('Error al procesar la factura con Gemini:', error);
    return res.status(500).json({
      error: 'Error al procesar la factura con inteligencia artificial: ' + (error?.message || 'Error desconocido'),
      details: error?.message
    });
  }
});

// Setup Vite or static serving
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
