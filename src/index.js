require('dotenv').config();
const BinanceScraper = require('./binanceScraper');
const SupabaseClient = require('./supabaseClient');

class ExchangeRateUpdater {
  constructor() {
    this.binanceScraper = new BinanceScraper();
    this.supabaseClient = new SupabaseClient();
  }

  /**
   * Ejecuta el proceso completo de actualización
   * @returns {Promise<Object>} Resultado de la actualización
   */
  async updateRate() {
    try {
      console.log('🚀 Iniciando actualización de tasa de cambio USDT/BOB...');
      console.log(`📅 Fecha y hora: ${new Date().toLocaleString('es-BO', { timeZone: 'America/La_Paz' })}`);

      // Paso 1: Verificar conexión con Supabase
      console.log('\n📡 Verificando conexión con Supabase...');
      const isConnected = await this.supabaseClient.testConnection();
      if (!isConnected) {
        throw new Error('No se puede conectar a Supabase');
      }

      // Paso 2: Obtener tasa actual de Binance P2P
      console.log('\n💱 Obteniendo tasa de cambio desde Binance P2P...');
      const rateInfo = await this.binanceScraper.getCompleteRateInfo();

      // Paso 3: Validar que la tasa sea razonable
      if (!this.validateRate(rateInfo.price)) {
        throw new Error(`Tasa de cambio fuera de rango razonable: ${rateInfo.price}`);
      }

      // Paso 4: Obtener tasa anterior para comparación
      const previousRate = await this.supabaseClient.getCurrentRate();
      const priceChange = previousRate ? (rateInfo.price - previousRate.rate_bob).toFixed(2) : 'N/A';
      const percentChange = previousRate ?
        (((rateInfo.price - previousRate.rate_bob) / previousRate.rate_bob) * 100).toFixed(2) : 'N/A';

      // Paso 5: Actualizar en Supabase
      console.log('\n💾 Actualizando en Supabase...');
      const updateResult = await this.supabaseClient.updateExchangeRate(rateInfo);

      // Paso 6: Preparar resumen
      const summary = {
        success: true,
        newRate: rateInfo.price.toFixed(2),
        previousRate: previousRate?.rate_bob?.toFixed(2) || null,
        priceChange: priceChange,
        percentChange: percentChange,
        spread: rateInfo.spread.toFixed(2),
        spreadPercentage: rateInfo.spreadPercentage,
        buyPrice: rateInfo.buyPrice.toFixed(2),
        sellPrice: rateInfo.sellPrice.toFixed(2),
        buyOffers: rateInfo.buyInfo.offersCount,
        sellOffers: rateInfo.sellInfo.offersCount,
        timestamp: new Date().toISOString(),
        timezone: 'America/La_Paz'
      };

      // Paso 7: Mostrar resumen
      this.displaySummary(summary);

      return summary;

    } catch (error) {
      console.error('\n❌ Error en actualización:', error.message);

      const errorSummary = {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
        timezone: 'America/La_Paz'
      };

      return errorSummary;
    }
  }

  /**
   * Valida que la tasa de cambio esté en un rango razonable
   * @param {number} rate - Tasa de cambio a validar
   * @returns {boolean} True si es válida
   */
  validateRate(rate) {
    const minRate = 8.0;
    const maxRate = 15.0;

    if (rate < minRate || rate > maxRate) {
      console.warn(`⚠️ Tasa ${rate} fuera de rango razonable [${minRate}, ${maxRate}]`);
      return false;
    }

    return true;
  }

  /**
   * Muestra un resumen formateado de la actualización
   * @param {Object} summary - Resumen de la actualización
   */
  displaySummary(summary) {
    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMEN DE ACTUALIZACIÓN USDT/BOB');
    console.log('='.repeat(60));

    if (summary.success) {
      console.log(`✅ Estado: Exitoso`);
      console.log(`💰 Nueva tasa: ${summary.newRate} BOB/USDT`);

      if (summary.previousRate) {
        const changeSymbol = summary.priceChange >= 0 ? '📈' : '📉';
        console.log(`${changeSymbol} Cambio: ${summary.priceChange} BOB (${summary.percentChange}%)`);
        console.log(`📊 Anterior: ${summary.previousRate} BOB/USDT`);
      } else {
        console.log(`🆕 Primera tasa registrada`);
      }

      console.log(`💱 Precio compra: ${summary.buyPrice} BOB/USDT`);
      console.log(`💱 Precio venta: ${summary.sellPrice} BOB/USDT`);
      console.log(`📊 Spread: ${summary.spread} BOB (${summary.spreadPercentage}%)`);
      console.log(`🔢 Ofertas compra: ${summary.buyOffers}`);
      console.log(`🔢 Ofertas venta: ${summary.sellOffers}`);
    } else {
      console.log(`❌ Estado: Fallido`);
      console.log(`🚨 Error: ${summary.error}`);
    }

    console.log(`⏰ Hora: ${new Date(summary.timestamp).toLocaleString('es-BO', { timeZone: 'America/La_Paz' })}`);
    console.log('🌍 Zona horaria: America/La_Paz');
    console.log('='.repeat(60));
  }

  /**
   * Ejecuta el proceso con manejo de errores y logging
   */
  async run() {
    try {
      const startTime = Date.now();

      console.log('\n🎯 Kuntur Express - Actualizador de Tasa USDT/BOB');
      console.log(`🔄 Iniciando proceso...`);

      const result = await this.updateRate();

      const duration = Date.now() - startTime;
      console.log(`\n⏱️ Duración total: ${duration}ms`);

      if (result.success) {
        console.log('🎉 Proceso completado exitosamente');
        process.exit(0);
      } else {
        console.log('💥 Proceso completado con errores');
        process.exit(1);
      }

    } catch (error) {
      console.error('\n💥 Error crítico:', error.message);
      console.error(error.stack);
      process.exit(1);
    }
  }
}

// Ejecutar si este archivo es llamado directamente
if (require.main === module) {
  const updater = new ExchangeRateUpdater();
  updater.run();
}

module.exports = ExchangeRateUpdater;