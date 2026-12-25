import { FIELD_LABEL } from "@/app/components/ui/label-styles";

type FormFieldProps = {
  id: string;
  defaultValue?: string;
  type?: "text" | "password";
  placeholder?: string;
};

/** A required input, named and labelled from its id. */
export function FormField({
  id,
  defaultValue,
  type = "text",
  placeholder,
}: FormFieldProps) {
  const displayLabel = id.charAt(0).toUpperCase() + id.slice(1);

  return (
    <div className="flex flex-col space-y-2">
      <label htmlFor={id} className={FIELD_LABEL}>
        {displayLabel}
      </label>
      <input
        type={type}
        id={id}
        name={id}
        defaultValue={defaultValue}
        required
        placeholder={placeholder}
        className="w-full px-3 py-[9px] bg-white border border-gray-200 rounded-md text-sm focus:outline-none focus:border-sky-600 transition-colors placeholder:text-gray-400"
      />
    </div>
  );
}
