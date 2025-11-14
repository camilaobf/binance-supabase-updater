const axios = require('axios');
const cheerio = require('cheerio');

class BinanceScraper {
  constructor() {
    this.baseUrl = 'https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search';
    this.headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'en-US,en;q=0.9,es;q=0.8',
      'Referer': 'https://p2p.binance.com/',
      'Origin': 'https://p2p.binance.com'
    };
  }

  /**
   * Obtiene el precio promedio de USDT/BOB desde Binance P2P
   * @param {string} tradeType - 'BUY' para comprar USDT con BOB, 'SELL' para vender USDT por BOB
   * @param {number} limit - Cantidad de ofertas a considerar (default: 20)
   * @returns {Promise<number>} Precio promedio
   */
  async getUSDTToBOBRate(tradeType = 'BUY', limit = 20) {
    try {
      console.log(`🔍 Obteniendo cotización USDT/BOB - Tipo: ${tradeType}`);

      const payload = {
        asset: 'USDT',
        fiat: 'BOB',
        merchantCheck: false,
        page: 1,
        publisherType: null,
        rows: limit,
        tradeType: tradeType,
        payTypes: [],
        classifies: ['mass', 'professionally'],
        countries: ['BOL']
      };

      const response = await axios.post(this.baseUrl, payload, {
        headers: this.headers,
        timeout: 10000
      });

      if (!response.data || !response.data.data || response.data.data.length === 0) {
        throw new Error('No se encontraron ofertas de USDT/BOB');
      }

      const offers = response.data.data;
      console.log(`📊 Se encontraron ${offers.length} ofertas`);

      // Filtrar ofertas válidas
      const validOffers = offers.filter(offer => {
        return offer.adv &&
               offer.adv.price &&
               !isNaN(parseFloat(offer.adv.price)) &&
               offer.adv.sellable &&
               parseFloat(offer.adv.sellable) >= 10; // Mínimo 10 USDT
      });

      if (validOffers.length === 0) {
        throw new Error('No se encontraron ofertas válidas de USDT/BOB');
      }

      console.log(`✅ ${validOffers.length} ofertas válidas encontradas`);

      // Calcular precio promedio
      const prices = validOffers.map(offer => parseFloat(offer.adv.price));
      const averagePrice = this.calculateWeightedAverage(validOffers);

      // Validar que el precio sea razonable (entre 8 y 15 BOB por USDT)
      if (averagePrice < 8 || averagePrice > 15) {
        throw new Error(`Precio fuera de rango razonable: ${averagePrice}`);
      }

      console.log(`💰 Precio promedio USDT/BOB: ${averagePrice.toFixed(2)}`);

      return {
        price: averagePrice,
        offersCount: validOffers.length,
        priceRange: {
          min: Math.min(...prices),
          max: Math.max(...prices),
          median: this.calculateMedian(prices)
        },
        timestamp: new Date().toISOString(),
        tradeType: tradeType
      };

    } catch (error) {
      console.error('❌ Error obteniendo cotización de Binance P2P:', error.message);

      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', JSON.stringify(error.response.data, null, 2));
      }

      throw error;
    }
  }

  /**
   * Calcula el promedio ponderado basado en la cantidad disponible
   * @param {Array} offers - Ofertas de Binance P2P
   * @returns {number} Precio promedio ponderado
   */
  calculateWeightedAverage(offers) {
    let totalWeightedPrice = 0;
    let totalWeight = 0;

    offers.forEach(offer => {
      const price = parseFloat(offer.adv.price);
      const amount = parseFloat(offer.adv.sellable) || 100; // Default 100 si no está disponible

      // Dar más peso a ofertas con mayor cantidad disponible
      const weight = Math.min(amount, 1000); // Cap weight at 1000

      totalWeightedPrice += price * weight;
      totalWeight += weight;
    });

    return totalWeight / totalWeight;
  }

  /**
   * Calcula la mediana de un array de precios
   * @param {Array} prices - Array de precios
   * @returns {number} Mediana
   */
  calculateMedian(prices) {
    const sorted = [...prices].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    }

    return sorted[mid];
  }

  /**
   * Obtiene tanto el precio de compra como venta y devuelve el promedio
   * @returns {Promise<Object>} Información completa de cotización
   */
  async getCompleteRateInfo() {
    try {
      // Obtener precio de compra (cuando nosotros compramos USDT con BOB)
      const buyInfo = await this.getUSDTToBOBRate('BUY');

      // Esperar un momento para evitar rate limiting
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Obtener precio de venta (cuando nosotros vendemos USDT por BOB)
      const sellInfo = await this.getUSDTToBOBRate('SELL');

      // Calcular precio final (promedio entre compra y venta)
      const finalPrice = (buyInfo.price + sellInfo.price) / 2;

      console.log(`📈 Precio final USDT/BOB: ${finalPrice.toFixed(2)} (compra: ${buyInfo.price.toFixed(2)}, venta: ${sellInfo.price.toFixed(2)})`);

      return {
        price: finalPrice,
        buyPrice: buyInfo.price,
        sellPrice: sellInfo.price,
        spread: sellInfo.price - buyInfo.price,
        spreadPercentage: ((sellInfo.price - buyInfo.price) / buyInfo.price * 100).toFixed(2),
        buyInfo: {
          offersCount: buyInfo.offersCount,
          priceRange: buyInfo.priceRange
        },
        sellInfo: {
          offersCount: sellInfo.offersCount,
          priceRange: sellInfo.priceRange
        },
        timestamp: new Date().toISOString(),
        source: 'binance_p2p'
      };

    } catch (error) {
      console.error('❌ Error obteniendo información completa:', error.message);
      throw error;
    }
  }
}

module.exports = BinanceScraper;