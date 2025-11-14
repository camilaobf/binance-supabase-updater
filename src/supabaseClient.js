const { createClient } = require('@supabase/supabase-js');

class SupabaseClient {
  constructor() {
    this.supabaseUrl = process.env.SUPABASE_URL;
    this.supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!this.supabaseUrl || !this.supabaseKey) {
      throw new Error('❌ SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY son requeridos');
    }

    this.client = createClient(this.supabaseUrl, this.supabaseKey);
    console.log('✅ Cliente Supabase inicializado');
  }

  /**
   * Actualiza o inserta la tasa de cambio USDT/BOB
   * @param {Object} rateInfo - Información de la tasa de cambio
   * @returns {Promise<Object>} Resultado de la operación
   */
  async updateExchangeRate(rateInfo) {
    try {
      console.log(`💾 Actualizando tasa de cambio en Supabase...`);

      // Verificar si ya existe un registro para USDT
      const { data: existingRate, error: fetchError } = await this.client
        .from('exchange_rates')
        .select('*')
        .eq('currency', 'USDT')
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw new Error(`Error obteniendo tasa existente: ${fetchError.message}`);
      }

      let result;
      const rateData = {
        currency: 'USDT',
        rate_bob: parseFloat(rateInfo.price.toFixed(2)),
        source: rateInfo.source || 'binance_p2p',
        updated_at: new Date().toISOString()
      };

      if (existingRate) {
        // Actualizar registro existente
        const { data, error } = await this.client
          .from('exchange_rates')
          .update(rateData)
          .eq('currency', 'USDT')
          .select();

        if (error) {
          throw new Error(`Error actualizando tasa: ${error.message}`);
        }

        result = {
          action: 'updated',
          data: data[0],
          previousRate: existingRate.rate_bob
        };

        console.log(`✅ Tasa actualizada: ${existingRate.rate_bob} → ${rateData.rate_bob}`);

      } else {
        // Insertar nuevo registro
        const { data, error } = await this.client
          .from('exchange_rates')
          .insert({
            ...rateData,
            created_at: new Date().toISOString()
          })
          .select();

        if (error) {
          throw new Error(`Error insertando tasa: ${error.message}`);
        }

        result = {
          action: 'inserted',
          data: data[0]
        };

        console.log(`✅ Tasa insertada: ${rateData.rate_bob}`);
      }

      // Guardar historial de tasas para análisis
      await this.saveRateHistory(rateInfo);

      return result;

    } catch (error) {
      console.error('❌ Error actualizando tasa de cambio en Supabase:', error.message);
      throw error;
    }
  }

  /**
   * Guarda historial de tasas para análisis y auditoría
   * @param {Object} rateInfo - Información completa de la tasa
   */
  async saveRateHistory(rateInfo) {
    try {
      const historyData = {
        currency: 'USDT',
        rate_bob: parseFloat(rateInfo.price.toFixed(2)),
        buy_price: parseFloat(rateInfo.buyPrice?.toFixed(2) || 0),
        sell_price: parseFloat(rateInfo.sellPrice?.toFixed(2) || 0),
        spread: parseFloat(rateInfo.spread?.toFixed(2) || 0),
        spread_percentage: parseFloat(rateInfo.spreadPercentage || 0),
        buy_offers_count: rateInfo.buyInfo?.offersCount || 0,
        sell_offers_count: rateInfo.sellInfo?.offersCount || 0,
        source: rateInfo.source || 'binance_p2p',
        price_min_buy: parseFloat(rateInfo.buyInfo?.priceRange?.min?.toFixed(2) || 0),
        price_max_buy: parseFloat(rateInfo.buyInfo?.priceRange?.max?.toFixed(2) || 0),
        price_median_buy: parseFloat(rateInfo.buyInfo?.priceRange?.median?.toFixed(2) || 0),
        price_min_sell: parseFloat(rateInfo.sellInfo?.priceRange?.min?.toFixed(2) || 0),
        price_max_sell: parseFloat(rateInfo.sellInfo?.priceRange?.max?.toFixed(2) || 0),
        price_median_sell: parseFloat(rateInfo.sellInfo?.priceRange?.median?.toFixed(2) || 0),
        created_at: new Date().toISOString()
      };

      // Nota: Esta tabla se debe crear manualmente en Supabase si se desea historial completo
      // CREATE TABLE exchange_rates_history ( ... );

      console.log('📊 Información de historial preparada (tabla history no implementada)');

    } catch (error) {
      console.warn('⚠️ No se pudo guardar historial:', error.message);
      // No lanzar error para no interrumpir el flujo principal
    }
  }

  /**
   * Obtiene la tasa de cambio actual desde Supabase
   * @returns {Promise<Object>} Tasa de cambio actual
   */
  async getCurrentRate() {
    try {
      const { data, error } = await this.client
        .from('exchange_rates')
        .select('*')
        .eq('currency', 'USDT')
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // No existe registro
        }
        throw new Error(`Error obteniendo tasa actual: ${error.message}`);
      }

      return data;

    } catch (error) {
      console.error('❌ Error obteniendo tasa actual:', error.message);
      throw error;
    }
  }

  /**
   * Verifica la conexión con Supabase
   * @returns {Promise<boolean>} True si la conexión es exitosa
   */
  async testConnection() {
    try {
      const { data, error } = await this.client
        .from('exchange_rates')
        .select('count')
        .limit(1);

      if (error) {
        throw new Error(`Error de conexión: ${error.message}`);
      }

      console.log('✅ Conexión con Supabase verificada');
      return true;

    } catch (error) {
      console.error('❌ Error verificando conexión con Supabase:', error.message);
      return false;
    }
  }

  /**
   * Obtiene estadísticas de las tasas de cambio
   * @param {number} days - Días hacia atrás para análisis
   * @returns {Promise<Object>} Estadísticas
   */
  async getRateStats(days = 30) {
    try {
      // Esta consulta requiere una tabla de historial para funcionar correctamente
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      console.log(`📈 Obteniendo estadísticas de los últimos ${days} días...`);

      // Por ahora devolver estadísticas básicas
      const currentRate = await this.getCurrentRate();

      return {
        currentRate: currentRate?.rate_bob || null,
        lastUpdated: currentRate?.updated_at || null,
        source: currentRate?.source || null,
        statsPeriod: `${days} días`
      };

    } catch (error) {
      console.error('❌ Error obteniendo estadísticas:', error.message);
      return null;
    }
  }
}

module.exports = SupabaseClient;