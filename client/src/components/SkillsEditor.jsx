import { useState } from 'react';
import {
  MAX_SKILLS_OFFERED,
  MAX_SKILLS_WANTED,
  SKILL_LEVELS,
  SUGGESTED_SKILLS,
} from '../constants/skills';

function SkillAutocompleteInput({
  id,
  placeholder,
  existingSkills,
  maxReached,
  onAdd,
  children,
}) {
  const [input, setInput] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const normalizedQuery = input.trim().toLowerCase();
  const existingSet = new Set(existingSkills);

  const suggestions = SUGGESTED_SKILLS.filter(
    (s) => !existingSet.has(s) && (!normalizedQuery || s.includes(normalizedQuery))
  ).slice(0, 8);

  const commitSkill = (rawValue) => {
    const normalized = rawValue.trim().toLowerCase();
    if (!normalized || maxReached) return;
    const added = onAdd(normalized);
    if (added) {
      setInput('');
      setActiveIndex(-1);
      setIsOpen(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && activeIndex >= 0 && suggestions[activeIndex]) {
        commitSkill(suggestions[activeIndex]);
      } else {
        commitSkill(input);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div className="relative">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1">
          <input
            id={id}
            type="text"
            value={input}
            disabled={maxReached}
            maxLength={50}
            autoComplete="off"
            placeholder={placeholder}
            onFocus={() => setIsOpen(true)}
            onBlur={() => setIsOpen(false)}
            onChange={(e) => {
              setInput(e.target.value);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100"
          />

          {isOpen && suggestions.length > 0 && !maxReached && (
            <ul
              role="listbox"
              className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg"
            >
              {suggestions.map((suggestion, idx) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      commitSkill(suggestion);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-sm ${
                      idx === activeIndex
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span>{suggestion}</span>
                    <span className="text-xs text-gray-400">Add</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {children}

        <button
          type="button"
          disabled={maxReached || !normalizedQuery}
          onClick={() => commitSkill(input)}
          className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </div>
    </div>
  );
}

export default function SkillsEditor({
  skillsOffered,
  skillsWanted,
  onChangeOffered,
  onChangeWanted,
}) {
  const [selectedLevel, setSelectedLevel] = useState('intermediate');
  const [offeredHint, setOfferedHint] = useState('');
  const [wantedHint, setWantedHint] = useState('');

  const handleAddOffered = (skill) => {
    setOfferedHint('');
    if (skillsOffered.some((item) => item.skill === skill)) {
      setOfferedHint(`"${skill}" is already in your offered skills.`);
      return false;
    }
    if (skillsOffered.length >= MAX_SKILLS_OFFERED) {
      setOfferedHint(`You can offer at most ${MAX_SKILLS_OFFERED} skills.`);
      return false;
    }
    onChangeOffered([...skillsOffered, { skill, level: selectedLevel }]);
    return true;
  };

  const handleUpdateOfferedLevel = (skill, nextLevel) => {
    onChangeOffered(
      skillsOffered.map((item) =>
        item.skill === skill ? { ...item, level: nextLevel } : item
      )
    );
  };

  const handleRemoveOffered = (skill) => {
    setOfferedHint('');
    onChangeOffered(skillsOffered.filter((item) => item.skill !== skill));
  };

  const handleAddWanted = (skill) => {
    setWantedHint('');
    if (skillsWanted.includes(skill)) {
      setWantedHint(`"${skill}" is already in your wanted skills.`);
      return false;
    }
    if (skillsWanted.length >= MAX_SKILLS_WANTED) {
      setWantedHint(`You can want at most ${MAX_SKILLS_WANTED} skills.`);
      return false;
    }
    onChangeWanted([...skillsWanted, skill]);
    return true;
  };

  const handleRemoveWanted = (skill) => {
    setWantedHint('');
    onChangeWanted(skillsWanted.filter((item) => item !== skill));
  };

  return (
    <div className="space-y-6">
      {/* Skills Offered */}
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="skills-offered-input" className="block text-sm font-medium text-gray-700">
            Skills Offered (what you can teach)
          </label>
          <span className="text-xs text-gray-500">
            {skillsOffered.length}/{MAX_SKILLS_OFFERED}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-gray-500">
          Pick a suggested skill or type a custom one and choose your proficiency level.
        </p>

        <div className="mt-2">
          <SkillAutocompleteInput
            id="skills-offered-input"
            placeholder="e.g. react, guitar, spanish..."
            existingSkills={skillsOffered.map((item) => item.skill)}
            maxReached={skillsOffered.length >= MAX_SKILLS_OFFERED}
            onAdd={handleAddOffered}
          >
            <select
              aria-label="Skill level"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="rounded-md border border-gray-300 bg-white px-2.5 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </SkillAutocompleteInput>
        </div>

        {offeredHint && <p className="mt-1.5 text-xs text-amber-700">{offeredHint}</p>}

        {skillsOffered.length === 0 ? (
          <p className="mt-3 text-xs text-gray-500">No skills offered added yet.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {skillsOffered.map((item) => (
              <span
                key={item.skill}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 py-1 pl-3 pr-2 text-xs font-medium text-indigo-800"
              >
                <span>{item.skill}</span>
                <select
                  aria-label={`Level for ${item.skill}`}
                  value={item.level}
                  onChange={(e) => handleUpdateOfferedLevel(item.skill, e.target.value)}
                  className="rounded bg-white/80 px-1 py-0.5 text-[11px] capitalize text-indigo-700 focus:outline-none"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleRemoveOffered(item.skill)}
                  aria-label={`Remove ${item.skill}`}
                  className="ml-0.5 rounded-full px-1 text-indigo-500 hover:bg-indigo-200 hover:text-indigo-900"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Skills Wanted */}
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="skills-wanted-input" className="block text-sm font-medium text-gray-700">
            Skills Wanted (what you want to learn)
          </label>
          <span className="text-xs text-gray-500">
            {skillsWanted.length}/{MAX_SKILLS_WANTED}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-gray-500">
          Pick a suggested skill or type a custom skill you&apos;d like to learn.
        </p>

        <div className="mt-2">
          <SkillAutocompleteInput
            id="skills-wanted-input"
            placeholder="e.g. python, figma, french..."
            existingSkills={skillsWanted}
            maxReached={skillsWanted.length >= MAX_SKILLS_WANTED}
            onAdd={handleAddWanted}
          />
        </div>

        {wantedHint && <p className="mt-1.5 text-xs text-amber-700">{wantedHint}</p>}

        {skillsWanted.length === 0 ? (
          <p className="mt-3 text-xs text-gray-500">No skills wanted added yet.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {skillsWanted.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 py-1 pl-3 pr-2 text-xs font-medium text-emerald-800"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveWanted(skill)}
                  aria-label={`Remove ${skill}`}
                  className="rounded-full px-1 text-emerald-600 hover:bg-emerald-200 hover:text-emerald-900"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
