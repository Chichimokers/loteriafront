import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'https://inventory.cloudns.be/api/v1';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('access_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  if (!(config.data instanceof FormData)) {
    config.headers['Content-Type'] = 'application/json';
  }
  
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          const response = await axios.post(`${API_URL}/usuarios/token/refresh/`, {
            refresh: refreshToken,
          });
          
          const { access } = response.data as { access: string };
          localStorage.setItem('access_token', access);
          
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${access}`;
          }
          return api(originalRequest);
        }
      } catch {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

export const authService = {
  register: async (data: { email: string; password: string; movil: string; tarjeta_bancaria: string; banco: string }) => {
    const response = await api.post('/usuarios/', data);
    return response.data;
  },
  
  login: async (data: { email: string; password: string }) => {
    const response = await api.post('/usuarios/token/', data);
    const { access, refresh } = response.data as { access: string; refresh: string; user_id: number; email: string };
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    return response.data;
  },
  
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  },
  
  getCurrentUser: async () => {
    const response = await api.get('/usuarios/me/');
    return response.data;
  },

  updateProfile: async (data: Partial<{ movil: string; tarjeta_bancaria: string; banco: string }>) => {
    const response = await api.patch('/usuarios/me/', data);
    return response.data;
  },
};

export const lotteryService = {
  getLoterias: async () => {
    const response = await api.get('/loterias/loterias/');
    return response.data;
  },
  
  getTiradasActivas: async () => {
    const response = await api.get('/loterias/tiradas/activas/');
    return response.data;
  },
  
  getTiradas: async () => {
    const response = await api.get('/loterias/tiradas/');
    return response.data;
  },
  
  getResultadosHoy: async () => {
    const response = await api.get('/loterias/tiradas/resultados_hoy/');
    return response.data;
  },
  
  getModalidades: async () => {
    const response = await api.get('/loterias/modalidades/');
    return response.data;
  },
};

export const apuestaService = {
  createApuesta: async (data: { tirada_id: number; modalidad_id: number; numeros: string[] | string[][]; monto_por_numero: number }) => {
    const response = await api.post('/apuestas/', data);
    return response.data;
  },

  createCandado: async (data: { tirada_id: number; numeros: string[]; monto_por_numero: number }) => {
    const response = await api.post('/apuestas/candado/', data);
    return response.data;
  },
  
  getApuestas: async () => {
    const response = await api.get('/apuestas/mis_apuestas/');
    return response.data;
  },
};

export const acreditacionService = {
  createAcreditacion: async (data: { tarjeta: number; monto: number; sms_confirmacion: string; id_transferencia: string }) => {
    const response = await api.post('/usuarios/acreditaciones/', data);
    return response.data;
  },
  
  getAcreditaciones: async (estado?: string) => {
    const params = estado ? { estado } : {};
    const response = await api.get('/usuarios/acreditaciones/', { params });
    return response.data;
  },
  
  approveAcreditacion: async (id: number) => {
    const response = await api.patch(`/usuarios/acreditaciones/${id}/aprobar/`);
    return response.data;
  },
  
  rejectAcreditacion: async (id: number) => {
    const response = await api.patch(`/usuarios/acreditaciones/${id}/rechazar/`);
    return response.data;
  },
};

export const extraccionService = {
  createExtraccion: async (data: { monto: number }) => {
    const response = await api.post('/usuarios/extracciones/', data);
    return response.data;
  },
  
  getExtracciones: async (estado?: string) => {
    const params = estado ? { estado } : {};
    const response = await api.get('/usuarios/extracciones/', { params });
    return response.data;
  },
  
  approveExtraccion: async (id: number) => {
    const response = await api.patch(`/usuarios/extracciones/${id}/aprobar/`);
    return response.data;
  },
  
  rejectExtraccion: async (id: number) => {
    const response = await api.patch(`/usuarios/extracciones/${id}/rechazar/`);
    return response.data;
  },
};

export const usuarioService = {
  getUsuarios: async () => {
    const response = await api.get('/usuarios/');
    return response.data;
  },
  
  updateUsuario: async (id: number, data: Partial<{ movil: string; tarjeta_bancaria: string; banco: string; saldo_principal: number; saldo_extraccion: number; is_active: boolean }>) => {
    const response = await api.patch(`/usuarios/${id}/`, data);
    return response.data;
  },

  ajustarSaldo: async (id: number, data: { monto: number; tipo: 'principal' | 'extraccion'; operacion: 'sumar' | 'restar' }) => {
    const response = await api.patch(`/usuarios/${id}/ajustar_saldo/`, data);
    return response.data;
  },
};

export const tarjetaService = {
  getTarjetas: async () => {
    const response = await api.get('/usuarios/tarjetas/');
    return response.data;
  },
};

export const resultadoService = {
  createResultado: async (data: { tirada_id: number; pick_3: string; pick_4: string }) => {
    const response = await api.post('/loterias/tiradas/ingresar_resultado/', data);
    return response.data;
  },
  
  getResultados: async () => {
    const response = await api.get('/loterias/resultados/');
    return response.data;
  },
};

export const modalidadService = {
  updateModalidad: async (id: number, data: { premio_por_peso: number }) => {
    const response = await api.patch(`/loterias/modalidades/${id}/`, data);
    return response.data;
  },
};

export const adminService = {
  getMetricas: async () => {
    const response = await api.get('/admin/metricas/');
    return response.data;
  },
};

export const notificacionService = {
  // Cliente
  getNotificaciones: async () => {
    const response = await api.get('/notificaciones/');
    return response.data;
  },
  getNoLeidas: async () => {
    const response = await api.get('/notificaciones/no_leidas/');
    return response.data;
  },
  leerNotificacion: async (id: number) => {
    const response = await api.patch(`/notificaciones/${id}/leer/`);
    return response.data;
  },
  leerTodas: async () => {
    const response = await api.patch('/notificaciones/leer_todas/');
    return response.data;
  },
  // Admin
  getAdminNotificaciones: async () => {
    const response = await api.get('/notificaciones/admin/');
    return response.data;
  },
  getAdminNoLeidas: async () => {
    const response = await api.get('/notificaciones/admin/no_leidas/');
    return response.data;
  },
  leerTodasAdmin: async () => {
    const response = await api.patch('/notificaciones/admin/leer_todas/');
    return response.data;
  },
};

export default api;
