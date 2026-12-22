/**
 * AxonApply™ Frontend API Service
 */

import api from './api';

export const getAxonApplySummary = async () => {
  const { data } = await api.get('/axon-apply/summary');
  return data;
};

export const prepareAxonApplyKit = async (payload) => {
  const { data } = await api.post('/axon-apply/prepare-kit', payload, {
    timeout: 60000,
  });
  return data;
};

export const runAxonApplyPreflight = async (payload) => {
  const { data } = await api.post('/axon-apply/preflight', payload);
  return data;
};

export const fillAxonApplyForm = async (payload) => {
  const { data } = await api.post('/axon-apply/fill-form', payload);
  return data;
};

export const completeAxonApplyWorkflow = async (payload) => {
  const { data } = await api.post('/axon-apply/complete', payload);
  return data;
};

export const logAxonApplyEvent = async (payload) => {
  const { data } = await api.post('/axon-apply/events', payload);
  return data;
};
