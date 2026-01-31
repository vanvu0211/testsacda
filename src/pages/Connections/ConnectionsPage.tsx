import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Space,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  message,
  Popconfirm,
  Card,
  Row,
  Col,
  Statistic,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  LinkOutlined,
  DisconnectOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { apiClient } from '../../services/api';

const { Option } = Select;
const { TextArea } = Input;

interface Connection {
  id: number;
  projectId: number;
  name: string;
  protocolType: number;
  configuration: string;
  isActive: boolean;
  isConnected: boolean;
  lastConnectedDate?: string;
}

const protocolTypes = [
  { value: 1, label: 'Modbus TCP' },
  { value: 2, label: 'Modbus RTU' },
  { value: 3, label: 'MQTT' },
  { value: 4, label: 'OPC UA' },
  { value: 5, label: 'Siemens S7' },
  { value: 6, label: 'Mitsubishi' },
  { value: 7, label: 'Allen-Bradley' },
  { value: 8, label: 'Keyence' },
];

export const ConnectionsPage: React.FC = () => {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingConnection, setEditingConnection] = useState<Connection | null>(null);
  const [form] = Form.useForm();
  const [stats, setStats] = useState({ total: 0, connected: 0, disconnected: 0 });

  useEffect(() => {
    loadConnections();
  }, []);

  const loadConnections = async () => {
    setLoading(true);
    try {
      // For now, using projectId = 1 (you can make this dynamic later)
      const response = await apiClient.get<Connection[]>('/api/connections/project/1');
      setConnections(response);
      updateStats(response);
    } catch (error) {
      message.error('Failed to load connections');
    } finally {
      setLoading(false);
    }
  };

  const updateStats = (conns: Connection[]) => {
    setStats({
      total: conns.length,
      connected: conns.filter(c => c.isConnected).length,
      disconnected: conns.filter(c => !c.isConnected).length,
    });
  };

  const handleCreate = () => {
    setEditingConnection(null);
    form.resetFields();
    form.setFieldsValue({
      projectId: 1,
      protocolType: 1,
      configuration: '{"IpAddress":"192.168.1.100","Port":"502"}',
    });
    setModalVisible(true);
  };

  const handleEdit = (connection: Connection) => {
    setEditingConnection(connection);
    form.setFieldsValue(connection);
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await apiClient.delete(`/api/connections/${id}`);
      message.success('Connection deleted successfully');
      loadConnections();
    } catch (error) {
      message.error('Failed to delete connection');
    }
  };

  const handleConnect = async (id: number) => {
    try {
      const response: any = await apiClient.post(`/api/connections/${id}/connect`);
      if (response.success) {
        message.success('Connected successfully');
        loadConnections();
      } else {
        message.error('Connection failed');
      }
    } catch (error) {
      message.error('Failed to connect');
    }
  };

  const handleDisconnect = async (id: number) => {
    try {
      const response: any = await apiClient.post(`/api/connections/${id}/disconnect`);
      if (response.success) {
        message.success('Disconnected successfully');
        loadConnections();
      } else {
        message.error('Disconnect failed');
      }
    } catch (error) {
      message.error('Failed to disconnect');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      if (editingConnection) {
        await apiClient.put(`/api/connections/${editingConnection.id}`, values);
        message.success('Connection updated successfully');
      } else {
        await apiClient.post('/api/connections', values);
        message.success('Connection created successfully');
      }
      
      setModalVisible(false);
      loadConnections();
    } catch (error) {
      message.error('Failed to save connection');
    }
  };

  const getProtocolConfigTemplate = (protocolType: number): string => {
    switch (protocolType) {
      case 1: // Modbus TCP
        return JSON.stringify({
          IpAddress: '192.168.1.100',
          Port: '502',
          Timeout: '5000',
        }, null, 2);
      case 2: // Modbus RTU
        return JSON.stringify({
          SerialPort: 'COM1',
          BaudRate: '9600',
          Parity: 'None',
          DataBits: '8',
          StopBits: '1',
        }, null, 2);
      case 3: // MQTT
        return JSON.stringify({
          IpAddress: 'localhost',
          Port: '1883',
          ClientId: 'WebSCADA_Client',
          Username: '',
          Password: '',
          UseTls: 'false',
        }, null, 2);
      case 4: // OPC UA
        return JSON.stringify({
          EndpointUrl: 'opc.tcp://localhost:4840',
          Username: '',
          Password: '',
        }, null, 2);
      default:
        return '{}';
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Protocol',
      dataIndex: 'protocolType',
      key: 'protocolType',
      render: (type: number) => protocolTypes.find(p => p.value === type)?.label || 'Unknown',
    },
    {
      title: 'Status',
      dataIndex: 'isConnected',
      key: 'isConnected',
      render: (isConnected: boolean, record: Connection) => (
        <Tag color={isConnected ? 'success' : 'default'} icon={isConnected ? <LinkOutlined /> : <DisconnectOutlined />}>
          {isConnected ? 'Connected' : 'Disconnected'}
        </Tag>
      ),
    },
    {
      title: 'Last Connected',
      dataIndex: 'lastConnectedDate',
      key: 'lastConnectedDate',
      render: (date: string) => date ? new Date(date).toLocaleString() : 'Never',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: Connection) => (
        <Space>
          {!record.isConnected ? (
            <Button
              type="primary"
              size="small"
              icon={<LinkOutlined />}
              onClick={() => handleConnect(record.id)}
            >
              Connect
            </Button>
          ) : (
            <Button
              size="small"
              icon={<DisconnectOutlined />}
              onClick={() => handleDisconnect(record.id)}
            >
              Disconnect
            </Button>
          )}
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure you want to delete this connection?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic
              title="Total Connections"
              value={stats.total}
              prefix={<ThunderboltOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="Connected"
              value={stats.connected}
              valueStyle={{ color: '#3f8600' }}
              prefix={<LinkOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="Disconnected"
              value={stats.disconnected}
              prefix={<DisconnectOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title="Connections"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            New Connection
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={connections}
          rowKey="id"
          loading={loading}
        />
      </Card>

      <Modal
        title={editingConnection ? 'Edit Connection' : 'New Connection'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="projectId" hidden>
            <Input />
          </Form.Item>

          <Form.Item
            name="name"
            label="Connection Name"
            rules={[{ required: true, message: 'Please enter connection name' }]}
          >
            <Input placeholder="e.g., Main PLC" />
          </Form.Item>

          <Form.Item
            name="protocolType"
            label="Protocol Type"
            rules={[{ required: true }]}
          >
            <Select
              placeholder="Select protocol"
              onChange={(value) => {
                form.setFieldsValue({
                  configuration: getProtocolConfigTemplate(value),
                });
              }}
            >
              {protocolTypes.map(protocol => (
                <Option key={protocol.value} value={protocol.value}>
                  {protocol.label}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="configuration"
            label="Configuration (JSON)"
            rules={[
              { required: true, message: 'Please enter configuration' },
              {
                validator: (_, value) => {
                  try {
                    JSON.parse(value);
                    return Promise.resolve();
                  } catch {
                    return Promise.reject('Invalid JSON format');
                  }
                },
              },
            ]}
          >
            <TextArea rows={8} placeholder='{"IpAddress":"192.168.1.100","Port":"502"}' />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
