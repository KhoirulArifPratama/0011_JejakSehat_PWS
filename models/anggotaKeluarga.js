module.exports = (sequelize, DataTypes) => {
  const AnggotaKeluarga = sequelize.define("AnggotaKeluarga", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    nama_lengkap: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    hubungan: {
      type: DataTypes.STRING(30),
      allowNull: false
    },
    tanggal_lahir: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    jenis_kelamin: {
      type: DataTypes.ENUM("L", "P"),
      allowNull: true
    },
    golongan_darah: {
      type: DataTypes.STRING(10),
      allowNull: true
    },
    tinggi_cm: {
      type: DataTypes.SMALLINT,
      allowNull: true
    },
    berat_kg: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      get() {
        const value = this.getDataValue("berat_kg");
        return value === null || value === undefined ? null : Number(value);
      }
    },
    catatan: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: "anggota_keluarga",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at"
  });

  AnggotaKeluarga.associate = (models) => {
    AnggotaKeluarga.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "user",
      onDelete: "CASCADE"
    });
    AnggotaKeluarga.hasMany(models.RiwayatKesehatan, {
      foreignKey: "anggota_id",
      as: "riwayat",
      onDelete: "CASCADE"
    });
    AnggotaKeluarga.hasMany(models.Kunjungan, {
      foreignKey: "anggota_id",
      as: "kunjungan",
      onDelete: "CASCADE"
    });
  };

  return AnggotaKeluarga;
};
