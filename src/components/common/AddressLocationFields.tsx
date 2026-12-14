import React, { useEffect, useId, useRef, useState } from 'react';
import { getGeography, GeographyOption } from '../../lib/geography';

export interface AddressLocation {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface AddressLocationFieldsProps {
  value: AddressLocation;
  onChange: (value: AddressLocation) => void;
  inputClassName: string;
  labelClassName: string;
  disabled?: boolean;
}

const matchesOption = (options: GeographyOption[], value: string) =>
  options.find((option) => option.name.toLowerCase() === value.trim().toLowerCase()
    || option.iso2?.toLowerCase() === value.trim().toLowerCase());

export const AddressLocationFields: React.FC<AddressLocationFieldsProps> = ({
  value,
  onChange,
  inputClassName,
  labelClassName,
  disabled = false,
}) => {
  const listId = useId();
  const onChangeRef = useRef(onChange);
  const [countries, setCountries] = useState<GeographyOption[]>([]);
  const [states, setStates] = useState<GeographyOption[]>([]);
  const [cities, setCities] = useState<GeographyOption[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadError, setLoadError] = useState('');
  onChangeRef.current = onChange;

  const selectedCountry = matchesOption(countries, value.country);
  const selectedState = matchesOption(states, value.state);

  useEffect(() => {
    let active = true;
    getGeography({ type: 'countries' })
      .then((options) => {
        if (active) setCountries(options);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load address countries:', error);
          setLoadError('Location suggestions could not be loaded. You can enter the address manually.');
        }
      })
      .finally(() => {
        if (active) setLoadingCountries(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCountry?.iso2) {
      setStates([]);
      setCities([]);
      setLoadingStates(false);
      setLoadingCities(false);
      return;
    }

    let active = true;
    setLoadingStates(true);
    setLoadError('');
    getGeography({ type: 'states', countryCode: selectedCountry.iso2 })
      .then((options) => {
        if (active) setStates(options);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load address states:', error);
          setLoadError('State suggestions could not be loaded. You can enter the address manually.');
        }
      })
      .finally(() => {
        if (active) setLoadingStates(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCountry?.iso2]);

  useEffect(() => {
    if (!selectedCountry?.iso2 || !selectedState?.iso2) {
      setCities([]);
      setLoadingCities(false);
      return;
    }

    let active = true;
    setLoadingCities(true);
    setLoadError('');
    getGeography({
      type: 'cities',
      countryCode: selectedCountry.iso2,
      stateCode: selectedState.iso2,
    })
      .then((options) => {
        if (active) setCities(options);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Unable to load address cities:', error);
          setLoadError('City suggestions could not be loaded. You can enter the address manually.');
        }
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCountry?.iso2, selectedState?.iso2]);

  const updateField = (field: keyof AddressLocation, fieldValue: string) => {
    const updated = { ...value, [field]: fieldValue };
    if (field === 'country') {
      updated.state = '';
      updated.city = '';
      setStates([]);
      setCities([]);
    } else if (field === 'state') {
      updated.city = '';
      setCities([]);
    }
    onChangeRef.current(updated);
  };

  return (
    <div className="space-y-3">
      {loadError && (
        <p role="status" className="text-[11px] text-amber-700 dark:text-amber-300">
          {loadError}
        </p>
      )}
      <label className={labelClassName}>
        Street address
        <input
          type="text"
          value={value.street}
          onChange={(event) => updateField('street', event.target.value)}
          disabled={disabled}
          maxLength={160}
          autoComplete="street-address"
          className={inputClassName}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={labelClassName}>
          Country{loadingCountries && <span className="ml-1 font-normal text-slate-400">Loading…</span>}
          <input
            type="text"
            list={`${listId}-countries`}
            value={value.country}
            onChange={(event) => updateField('country', event.target.value)}
            disabled={disabled}
            maxLength={100}
            autoComplete="country-name"
            className={inputClassName}
          />
          <datalist id={`${listId}-countries`}>
            {countries.map((country) => <option key={country.iso2} value={country.name} />)}
          </datalist>
        </label>
        <label className={labelClassName}>
          State / province{loadingStates && <span className="ml-1 font-normal text-slate-400">Loading…</span>}
          <input
            type="text"
            list={`${listId}-states`}
            value={value.state}
            onChange={(event) => updateField('state', event.target.value)}
            disabled={disabled}
            maxLength={100}
            autoComplete="address-level1"
            className={inputClassName}
          />
          <datalist id={`${listId}-states`}>
            {states.map((state) => <option key={state.iso2 || state.name} value={state.name} />)}
          </datalist>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className={labelClassName}>
          City{loadingCities && <span className="ml-1 font-normal text-slate-400">Loading…</span>}
          <input
            type="text"
            list={`${listId}-cities`}
            value={value.city}
            onChange={(event) => updateField('city', event.target.value)}
            disabled={disabled}
            maxLength={100}
            autoComplete="address-level2"
            className={inputClassName}
          />
          <datalist id={`${listId}-cities`}>
            {cities.map((city) => <option key={city.id ?? city.name} value={city.name} />)}
          </datalist>
        </label>
        <label className={labelClassName}>
          Postal code
          <input
            type="text"
            value={value.postalCode}
            onChange={(event) => updateField('postalCode', event.target.value)}
            disabled={disabled}
            maxLength={24}
            autoComplete="postal-code"
            className={inputClassName}
          />
        </label>
      </div>
    </div>
  );
};
