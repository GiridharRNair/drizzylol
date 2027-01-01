import { useId } from "react";
import { Input } from "@/components/ui/input";

const MAX_LENGTH = 100;

export function PlaylistNameField(
    props: Pick<
        React.ComponentProps<typeof Input>,
        "value" | "onChange" | "onBlur"
    >,
) {
    const id = useId();

    return (
        <>
            {/* Safari ignores autoComplete="off", and offers to fill in people's own names if
                the label or placeholder has the word "name" in it. */}
            <label htmlFor={id} className="sr-only">
                Playlist
            </label>
            <Input
                id={id}
                placeholder="My playlist"
                maxLength={MAX_LENGTH}
                autoComplete="off"
                className="h-10"
                {...props}
            />
        </>
    );
}
