import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'Machine', id: 'LIST' };
const one = (id) => ({ type: 'Machine', id });

const touches = (_r, _e, { id }) => [one(id), listTag];

export const machinesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listMachines: build.query({
      query: (params) => ({ url: '/machines', params }),
      transformResponse: unwrap,
      providesTags: (r) => (r ? [...r.items.map(({ id }) => one(id)), listTag] : [listTag]),
    }),
    getMachine: build.query({
      query: (id) => ({ url: `/machines/${id}` }),
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [one(id)],
    }),
    createMachine: build.mutation({
      query: (body) => ({ url: '/machines', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
    updateMachine: build.mutation({
      query: ({ id, ...body }) => ({ url: `/machines/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),
    setMachineStatus: build.mutation({
      query: ({ id, ...body }) => ({ url: `/machines/${id}/status`, method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: (r, e, arg) => [...touches(r, e, arg), 'MachineEvents'],
    }),
    commissionMachine: build.mutation({
      query: ({ id, ...body }) => ({ url: `/machines/${id}/commission`, method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),
    getMachineLabels: build.query({
      query: (id) => ({ url: `/machines/${id}/labels` }),
      transformResponse: unwrap,
    }),

    addDevice: build.mutation({
      query: ({ id, ...body }) => ({ url: `/machines/${id}/devices`, method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),
    updateDevice: build.mutation({
      query: ({ id, deviceId, ...body }) => ({
        url: `/machines/${id}/devices/${deviceId}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),

    issueDeviceSecret: build.mutation({
      query: ({ id, deviceId }) => ({
        url: `/machines/${id}/devices/${deviceId}/secret`,
        method: 'POST',
      }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),

    addSlots: build.mutation({
      query: ({ id, ...body }) => ({ url: `/machines/${id}/slots`, method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),
    updateSlot: build.mutation({
      query: ({ id, slotId, ...body }) => ({
        url: `/machines/${id}/slots/${slotId}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),

    addSensor: build.mutation({
      query: ({ id, ...body }) => ({ url: `/machines/${id}/sensors`, method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),
    updateSensor: build.mutation({
      query: ({ id, sensorId, ...body }) => ({
        url: `/machines/${id}/sensors/${sensorId}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap,
      invalidatesTags: touches,
    }),

    setMapping: build.mutation({
      query: ({ id, ...body }) => ({ url: `/machines/${id}/mapping`, method: 'PUT', body }),
      transformResponse: unwrap,
      invalidatesTags: (r, e, arg) => [
        ...touches(r, e, arg),
        { type: 'Machine', id: `${arg.id}-history` },
      ],
    }),
    getMappingHistory: build.query({
      query: ({ id, ...params }) => ({ url: `/machines/${id}/mapping/history`, params }),
      transformResponse: unwrap,
      providesTags: (_r, _e, { id }) => [{ type: 'Machine', id: `${id}-history` }],
    }),
    listMachineEvents: build.query({
      query: ({ id, ...params }) => ({ url: `/machines/${id}/events`, params }),
      transformResponse: unwrap,
      providesTags: (_r, _e, { id }) => [{ type: 'MachineEvents', id }],
    }),
  }),
});

export const {
  useListMachinesQuery,
  useGetMachineQuery,
  useCreateMachineMutation,
  useUpdateMachineMutation,
  useSetMachineStatusMutation,
  useCommissionMachineMutation,
  useGetMachineLabelsQuery,
  useAddDeviceMutation,
  useUpdateDeviceMutation,
  useIssueDeviceSecretMutation,
  useAddSlotsMutation,
  useUpdateSlotMutation,
  useAddSensorMutation,
  useUpdateSensorMutation,
  useSetMappingMutation,
  useGetMappingHistoryQuery,
  useListMachineEventsQuery,
} = machinesApi;
