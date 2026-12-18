import { useEffect, useState } from "react";
import cancel from "../../../assets/icons/close.svg";
import { Button } from "../../../utils/Button";
import { Input } from "../../../utils/Input";
import toast from "../../../utils/Toast";
import { SelectDropDownImage } from "../../../utils/SelectDropdownImage";
import { cleanUpErr, RequestService } from "../../../services";

async function loadOptions(endpoint, isActive) {
  const options = [];
  let page = 1;
  while (isActive()) {
    const response = await RequestService.getParam(endpoint, { page, per_page: 100 });
    const { data, last_page } = response.data.data;
    options.push(...data);
    if (!Number.isInteger(last_page)) throw new Error('Invalid pagination');
    if (page >= last_page) break;
    page++;
  }
  return options;
}

export default function AddUpdate({ setShowCreate, item, fetch }) {
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState(item?.category || null);
  const [laundryItem, setLaundryItem] = useState(item?.laundry_item || null);
  const [name, setName] = useState(item?.name || "");
  const [price, setPrice] = useState(Number(item?.price) || "");
  const [unitType, setUnitType] = useState(
    item
      ? {
          name: item?.unit_type
            ? item.unit_type === "per_item"
              ? "Per Item"
              : item.unit_type === "per_kg"
              ? "Per Kg"
              : ""
            : "",
          value: item?.unit_type || "",
        }
      : null
  );
  const [turnaroundTime, setTurnaroundTime] = useState(
    item?.turnaround_time || ""
  );
  const [serviceCategories, setServiceCategories] = useState([]);
  const [laundryItems, setLaundryItems] = useState([]);

  const [optionsStatus, setOptionsStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const isActive = () => active;
    setOptionsStatus("loading");
    Promise.all([
      loadOptions("/service-categories", isActive),
      loadOptions("/laundry-items", isActive),
    ])
      .then(([categories, items]) => {
        if (!active) return;
        setServiceCategories(categories);
        setLaundryItems(items);
        setOptionsStatus("ready");
      })
      .catch(() => {
        if (active) setOptionsStatus("error");
        active = false;
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const payload = {
      service_category_id: category?.id || null,
      laundry_item_id: laundryItem?.id || null,
      name,
      price,
      unit_type: unitType.value,
      turnaround_time: turnaroundTime,
    };
    try {
      let response;
      if (item) {
        response = await RequestService.put(
          `/service-items/${item.id}`,
          payload
        );
      } else {
        response = await RequestService.post("/service-items", payload);
      }
      console.log(response);
      fetch();
      toast.success(`Service item ${item ? "updated" : "added"} successfully`);
      setShowCreate(false);
    } catch (error) {
      console.log(error);
      cleanUpErr(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="w-full h-full grow flex flex-col bg-white shadow overflow-y-auto">
      <div className="flex flex-col gap-1 py-2 px-3 sticky top-0 z-10 bg-white border-b">
        <h4 className="flex items-center relative font-extrabold text-xl gap-2 border-b pb-1">
          {item ? "Update Service Item" : "Add Service Item"}
          <img
            src={cancel}
            alt=""
            className="absolute right-1 cursor-pointer"
            onClick={() => setShowCreate(false)}
          />
        </h4>
        <p className="text-sm text-muted-foreground">
          {item
            ? "Update the details of this service item"
            : "Fill the form to add a new service item"}
        </p>
      </div>
      <form className="flex flex-col w-full gap-5 grow px-3 mt-5">
        <div className="flex flex-col gap-5">
          <Input
            placeholder="Name"
            type="text"
            selected={name}
            setSelected={setName}
          />
          <Input
            placeholder="Price (₦)"
            type="number"
            selected={price}
            setSelected={setPrice}
          />
          {optionsStatus === "loading" ? (
            <p role="status">Loading categories and laundry items?</p>
          ) : optionsStatus === "error" ? (
            <div role="alert" className="text-sm">
              Could not load categories and laundry items.{" "}
              <button
                type="button"
                className="font-semibold text-primary"
                onClick={() => setAttempt((value) => value + 1)}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <SelectDropDownImage
                items={serviceCategories}
                selected={category}
                setSelected={setCategory}
                placeholder="Service Category"
              />
              <SelectDropDownImage
                items={laundryItems}
                selected={laundryItem}
                setSelected={setLaundryItem}
                placeholder="Laundry Item"
              />
            </>
          )}
          <SelectDropDownImage
            items={[
              { name: "Per Item", value: "per_item" },
              { name: "Per Kg", value: "per_kg" },
            ]}
            selected={unitType}
            setSelected={setUnitType}
            placeholder="Unit Type"
          />
          <Input
            placeholder="Turnaround Time"
            type="number"
            selected={turnaroundTime}
            setSelected={setTurnaroundTime}
          />
        </div>
        <div className="w-full flex flex-col gap-2 items-center justify-center mt-auto mb-4">
          <Button
            name={item ? "Update Service Item" : "Add Service Item"}
            width="100%"
            onClick={submit}
            disabled={optionsStatus === "ready"}
            loading={loading}
          />
        </div>
      </form>
    </main>
  );
}
