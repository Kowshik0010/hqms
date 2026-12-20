import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Tag } from "primereact/tag";
import { Button } from "primereact/button";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";

export default function UserList() {
  const navigate = useNavigate();
  const { get, remove } = useApi();
  const [users, setUsers] = useState<any[]>([]);

  const fetchUsers = async () => {
    try {
      const res = await get(ENDPOINTS.GET_ALL_USERS);
      setUsers(res.data);
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
  };

  const deleteUser = async (id: number) => {
    await remove(`${ENDPOINTS.DELETE_USER}/${id}`);
    await fetchUsers();
  };

  const fetchUserById = async (id: number) => {
    try {
      const res = await get(`${ENDPOINTS.GET_USER_BY_ID}/${id}`);
      return res.data;
    } catch (err) {
      console.error("Failed to fetch user", err);
      return null;
    }
  };

  useEffect(() => {
    (async () => {
      await fetchUsers();
    })();
  }, []);

  const statusBody = (row: any) => {
    return (
      <Tag
        className="px-2"
        value={row.is_active ? "Active" : "Inactive"}
        severity={row.is_active ? "success" : "danger"}
      />
    );
  };

  const actionBody = (row: any) => {
    return (
      <div className="flex gap-2">
        <Button
          icon="pi pi-eye"
          outlined
          rounded
          size="small"
          severity="info"
          onClick={() => {
            fetchUserById(row.id).then((user) => {
              if (user) {
                navigate("/add-user", { state: { user } });
              }
            });
          }}
        />
        {row.is_active && (
          <Button
            icon="pi pi-trash"
            outlined
            rounded
            size="small"
            severity="danger"
            onClick={() => {
              deleteUser(row.id);
            }}
          />
        )}
      </div>
    );
  };
  return (
    <div className="p-4">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-semibold">Users List</h1>

        <Button
          label="Add User"
          icon="pi pi-plus"
          className="bg-primary text-white"
          onClick={() => navigate("/add-user")}
        />
      </div>

      {/* TABLE */}
      <div className="rounded-xl bg-white shadow-sm border border-gray-200">
        <DataTable value={users} paginator rows={5} className="p-3">
          <Column field="full_name" header="Name" />
          <Column field="email" header="Email" />
          <Column field="role.name" header="Role" />
          <Column field="department.name" header="Department" />
          <Column header="Status" body={statusBody} />
          <Column header="Actions" body={actionBody} />
        </DataTable>
      </div>
    </div>
  );
}
