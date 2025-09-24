import { create } from 'zustand';
import type { Paciente } from '../types/paciente';

interface EstadoAtendimento {
  pacientesEmEspera: Paciente[];
  pacientesEmAtendimento: Paciente[];
  adicionarPaciente: (paciente: Paciente) => void;
  iniciarAtendimento: (pacienteId: number) => void;
  finalizarAtendimento: (pacienteId: number) => void;
}

export const useAtendimentoStore = create<EstadoAtendimento>((set) => ({
  pacientesEmEspera: [],
  pacientesEmAtendimento: [],
  
  adicionarPaciente: (paciente) =>
    set((state) => ({
      pacientesEmEspera: [...state.pacientesEmEspera, paciente],
    })),
    
  iniciarAtendimento: (pacienteId) =>
    set((state) => {
      const paciente = state.pacientesEmEspera.find((p) => p.id === pacienteId);
      if (!paciente) return state;
      
      return {
        pacientesEmEspera: state.pacientesEmEspera.filter((p) => p.id !== pacienteId),
        pacientesEmAtendimento: [...state.pacientesEmAtendimento, paciente],
      };
    }),
    
  finalizarAtendimento: (pacienteId) =>
    set((state) => ({
      pacientesEmAtendimento: state.pacientesEmAtendimento.filter(
        (p) => p.id !== pacienteId
      ),
    })),
}));