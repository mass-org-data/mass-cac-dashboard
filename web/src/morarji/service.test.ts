import {expect, it, vi} from 'vitest';
import {createMorarjiService, type RosterRow} from './service';
import type {Rpc} from '../session/backend';

it('sends only the requested year, scoped centres, search, sort and page to the roster RPC', async () => {
  const rpc = vi.fn(async () => ({rows: [], total: 0}));
  const service = createMorarjiService(rpc as unknown as Rpc);
  expect(await service.page('year-id', ['centre-a'], true, {query:'ST_2',sort:'student',reverse:true,offset:10,limit:10})).toEqual({rows:[],total:0});
  expect(rpc).toHaveBeenCalledWith('morarji_roster_page', {p_year:'year-id',p_centres:['centre-a'],p_training_only:true,p_query:'ST_2',p_sort:'student',p_reverse:true,p_offset:10,p_limit:10});
  await service.page('year-id', [], false, {query:'',sort:'student',reverse:false,offset:0,limit:10});
  expect(rpc).toHaveBeenCalledTimes(1);
});

it('uses the stable child and enrolment IDs, both versions and the request UUID in one write', async () => {
  const row: RosterRow = {id:'child-uuid',student_id:'display-id',name:'Synthetic Learner',centre:'centre-a',centre_label:'Centre A',enrolment:'episode-uuid',
    enrolment_version:2,membership:'membership-uuid',version:4,editable:true,applied:true,appeared:true,passed:false};
  const rpc = vi.fn(async () => undefined);
  const service = createMorarjiService(rpc as unknown as Rpc);
  await service.save('year-id', row, {applied:false,appeared:null,passed:null}, 'request-uuid', true);
  expect(rpc).toHaveBeenCalledExactlyOnceWith('save_morarji_outcome', {p_request:'request-uuid',p_year:'year-id',p_child:'child-uuid',
    p_enrolment:'episode-uuid',p_enrolment_version:2,p_membership:'membership-uuid',p_expected:4,p_applied:false,p_appeared:null,p_passed:null,p_confirm_clear:true});
});
