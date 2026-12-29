"use client";
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Service, Staff } from '@/lib/types';

interface Props { studioId: string; staff: Staff[]; services: Service[]; onChange: () => void; onError: (msg: string) => void }

export function TeamPanel({ studioId, staff, services, onChange, onError }: Props) {
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.from('staff_profiles').insert({ studio_id: studioId, display_name: name, professional_bio: bio || null });
    if (error) return onError('The team member could not be added.');
    setName(''); setBio('');
    onError('');
    onChange();
  }

  async function assign(staffId: string, serviceId: string, checked: boolean) {
    if (!supabase) return;
    const table = supabase.from('staff_services');
    const { error } = checked
      ? await table.insert({ staff_id: staffId, service_id: serviceId })
      : await table.delete().eq('staff_id', staffId).eq('service_id', serviceId);
    if (error) return onError('The assignment could not be saved.');
    onChange();
  }

  async function setActive(id: string, active: boolean) {
    if (!supabase) return;
    const { error } = await supabase.from('staff_profiles').update({ active }).eq('id', id);
    if (error) return onError('The team member could not be updated.');
    onChange();
  }

  return (
    <>
      <form className="panel formPanel" onSubmit={add}>
        <h2>Add a team member</h2>
        <label>Name<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Professional background<textarea maxLength={500} placeholder="Training, certifications, specialities" value={bio} onChange={e => setBio(e.target.value)} /></label>
        <button className="primary">Add team member</button>
      </form>
      {staff.map(member => (
        <div className="panel formPanel" key={member.id}>
          <p className="simpleRow">
            <span>{member.display_name}{member.active ? '' : ' (inactive)'}</span>
            <button className="smallAction" onClick={() => setActive(member.id, !member.active)}>{member.active ? 'Deactivate' : 'Activate'}</button>
          </p>
          <fieldset className="checkList">
            <legend>Services they provide</legend>
            {services.map(s => (
              <label className="check" key={s.id}>
                <input type="checkbox" checked={member.staff_services.some(l => l.service_id === s.id)} onChange={e => assign(member.id, s.id, e.target.checked)} />
                {s.name}
              </label>
            ))}
            {!services.length && <span className="muted">Add a service first.</span>}
          </fieldset>
        </div>
      ))}
    </>
  );
}
